import assert from "node:assert/strict";
import { test } from "node:test";
import { Agent, Model } from "@strands-agents/sdk";
import { automatioTools } from "../dist/index.js";

/** Calls one tool, then stops. */
class Scripted extends Model {
  requests = [];
  constructor(name, input) {
    super();
    this.call = { name, input };
  }
  updateConfig() {}
  getConfig() {
    return { modelId: "scripted" };
  }
  async *stream(messages, options) {
    this.requests.push({ messages: structuredClone(messages.map((message) => message.toJSON?.() ?? message)), tools: options?.toolSpecs });
    const first = this.requests.length === 1;
    yield { type: "modelMessageStartEvent", role: "assistant" };
    if (first) {
      yield { type: "modelContentBlockStartEvent", start: { type: "toolUseStart", name: this.call.name, toolUseId: "call_1" } };
      yield { type: "modelContentBlockDeltaEvent", delta: { type: "toolUseInputDelta", input: JSON.stringify(this.call.input) } };
    } else {
      yield { type: "modelContentBlockStartEvent" };
      yield { type: "modelContentBlockDeltaEvent", delta: { type: "textDelta", text: "done" } };
    }
    yield { type: "modelContentBlockStopEvent" };
    yield { type: "modelMessageStopEvent", stopReason: first ? "toolUse" : "endTurn" };
  }
}

async function run(name, input, [status, body]) {
  const calls = [];
  const fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(body), { status });
  };
  const model = new Scripted(name, input);
  const agent = new Agent({ model, tools: automatioTools({ apiKey: "aut_test_FAKE_key", fetch }), printer: false });
  assert.match(String(await agent.invoke("go")), /done/);
  assert.equal(model.requests[0].tools.length, 4);
  return { calls, back: JSON.stringify(model.requests[1].messages.at(-1)) };
}

test("an agent calls the search and reads the result", async () => {
  const { calls, back } = await run("automatio_search", { query: "x" }, [200, { success: true, data: { results: [{ title: "a", url: "https://a.example" }] } }]);
  assert.match(back, /https:\/\/a\.example/);
  assert.deepEqual(calls, [{ query: "x" }]);
});

test("the model reads why a call was refused", async () => {
  const { back } = await run("automatio_read_page", { url: "https://example.com" }, [402, { error: "Out of credits.", remedy: { action: "Add credits." } }]);
  assert.match(back, /Automatio \(402\): Out of credits\. Add credits\./);
});
