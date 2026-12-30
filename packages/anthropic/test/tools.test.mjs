import assert from "node:assert/strict";
import { test } from "node:test";
import Anthropic from "@anthropic-ai/sdk";
import { automatioTools } from "../dist/index.js";

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** Runs the SDK's tool runner against a scripted Messages API that calls one tool, then stops. */
async function run(name, input, [status, body]) {
  const requests = [];
  const calls = [];
  const client = new Anthropic({
    apiKey: "FAKE",
    fetch: async (_url, init) => {
      requests.push(JSON.parse(init.body));
      const first = requests.length === 1;
      return json(200, {
        id: "msg", type: "message", role: "assistant", model: "scripted", stop_sequence: null,
        stop_reason: first ? "tool_use" : "end_turn", usage: { input_tokens: 1, output_tokens: 1 },
        content: first ? [{ type: "tool_use", id: "call_1", name, input }] : [{ type: "text", text: "done" }],
      });
    },
  });
  const fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return json(status, body);
  };
  const message = await client.beta.messages.toolRunner({
    model: "scripted", max_tokens: 100, messages: [{ role: "user", content: "go" }],
    tools: automatioTools({ apiKey: "aut_test_FAKE_key", fetch }),
  });
  assert.equal(message.content[0].text, "done");
  assert.deepEqual(requests[0].tools.map((tool) => tool.name), ["automatio_run_task", "automatio_search", "automatio_read_page", "automatio_screenshot"]);
  return { calls, back: requests[1].messages.at(-1).content[0] };
}

test("the tool runner calls the search and reads the result", async () => {
  const { calls, back } = await run("automatio_search", { query: "x" }, [200, { success: true, data: { results: [{ title: "a", url: "u" }] } }]);
  assert.deepEqual(JSON.parse(back.content), [{ title: "a", url: "u" }]);
  assert.deepEqual(calls, [{ query: "x" }]);
});

test("the model reads why a call was refused", async () => {
  const { back } = await run("automatio_read_page", { url: "https://example.com" }, [402, { error: "Out of credits.", remedy: { action: "Add credits." } }]);
  assert.equal(back.is_error, true);
  assert.match(back.content, /Automatio \(402\): Out of credits\. Add credits\./);
});
