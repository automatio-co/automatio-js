import assert from "node:assert/strict";
import { test } from "node:test";
import { Agent, Runner, Usage } from "@openai/agents";
import { automatioTools } from "../dist/index.js";

/** Runs an agent whose scripted model calls one tool, then stops. Returns what the model was given back. */
async function run(name, args, [status, body]) {
  const requests = [];
  const calls = [];
  const fetch = async (url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(body), { status });
  };
  const model = {
    async getResponse(request) {
      requests.push(request);
      return {
        usage: new Usage(),
        output: requests.length === 1
          ? [{ type: "function_call", callId: "call_1", name, arguments: JSON.stringify(args), status: "completed" }]
          : [{ type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: "done" }] }],
      };
    },
    async *getStreamedResponse() {},
  };
  const agent = new Agent({ name: "test", model, tools: automatioTools({ apiKey: "aut_test_FAKE_key", fetch }) });
  const result = await new Runner({ tracingDisabled: true }).run(agent, "go");
  assert.equal(result.finalOutput, "done");
  assert.equal(requests[0].tools.length, 4);
  return { calls, back: requests[1].input.find((item) => item.type === "function_call_result").output };
}
const text = (output) => (typeof output === "string" ? output : output.text);

test("an agent calls the search and reads the result", async () => {
  const { calls, back } = await run("automatio_search", { query: "x" }, [200, { success: true, data: { results: [{ title: "a", url: "u" }] } }]);
  assert.deepEqual(JSON.parse(text(back)), [{ title: "a", url: "u" }]);
  assert.deepEqual(calls, [{ query: "x" }]);
});

test("the model reads why a call was refused", async () => {
  const { back } = await run("automatio_read_page", { url: "https://example.com" }, [402, { error: "Out of credits.", remedy: { action: "Add credits." } }]);
  assert.equal(text(back), "Automatio (402): Out of credits. Add credits.");
});
