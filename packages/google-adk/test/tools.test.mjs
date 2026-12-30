import assert from "node:assert/strict";
import { test } from "node:test";
import { BaseLlm, InMemoryRunner, LlmAgent } from "@google/adk";
import { automatioTools } from "../dist/index.js";

/** Calls one tool, then stops. */
class Scripted extends BaseLlm {
  requests = [];
  constructor(name, args) {
    super({ model: "scripted" });
    this.call = { name, args };
  }
  async *generateContentAsync(request) {
    this.requests.push({ contents: structuredClone(request.contents), config: request.config });
    const part = this.requests.length === 1 ? { functionCall: { id: "call_1", ...this.call } } : { text: "done" };
    yield { content: { role: "model", parts: [part] } };
  }
  connect() {
    throw new Error("not used");
  }
}

async function run(name, args, [status, body]) {
  const calls = [];
  const fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(body), { status });
  };
  const model = new Scripted(name, args);
  const agent = new LlmAgent({ name: "test", model, tools: automatioTools({ apiKey: "aut_test_FAKE_key", fetch }) });
  const runner = new InMemoryRunner({ agent, appName: "test" });
  const session = await runner.sessionService.createSession({ appName: "test", userId: "u" });
  let last;
  for await (const event of runner.runAsync({ userId: "u", sessionId: session.id, newMessage: { role: "user", parts: [{ text: "go" }] } })) {
    last = event;
  }
  assert.equal(last.content.parts[0].text, "done");
  const declared = model.requests[0].config.tools.flatMap((tool) => tool.functionDeclarations ?? []);
  assert.deepEqual(declared.map((tool) => tool.name), ["automatio_run_task", "automatio_search", "automatio_read_page", "automatio_screenshot"]);
  return { calls, back: model.requests[1].contents.at(-1).parts[0].functionResponse.response };
}

test("an agent calls the search and reads the result", async () => {
  const { calls, back } = await run("automatio_search", { query: "x" }, [200, { success: true, data: { results: [{ title: "a", url: "u" }] } }]);
  assert.deepEqual(back.results, [{ title: "a", url: "u" }]);
  assert.deepEqual(calls, [{ query: "x" }]);
});

test("the model reads why a call was refused", async () => {
  const { back } = await run("automatio_read_page", { url: "https://example.com" }, [402, { error: "Out of credits.", remedy: { action: "Add credits." } }]);
  assert.match(back.error, /Automatio \(402\): Out of credits\. Add credits\./);
});
