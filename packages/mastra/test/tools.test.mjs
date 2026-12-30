import assert from "node:assert/strict";
import { test } from "node:test";
import { Agent } from "@mastra/core/agent";
import { MockLanguageModelV3 } from "ai/test";
import { automatioTools } from "../dist/index.js";

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
const options = (calls, answer) => ({
  apiKey: "aut_test_FAKE_key",
  fetch: async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(answer));
  },
});

test("a Mastra agent calls the search and reads the result", async () => {
  const calls = [];
  const prompts = [];
  const model = new MockLanguageModelV3({
    doGenerate: async ({ prompt }) => {
      prompts.push(prompt);
      return prompts.length === 1
        ? { content: [{ type: "tool-call", toolCallId: "1", toolName: "automatioSearch", input: JSON.stringify({ query: "x" }) }], finishReason: { unified: "tool-calls", raw: "tool" }, usage, warnings: [] }
        : { content: [{ type: "text", text: "done" }], finishReason: { unified: "stop", raw: "stop" }, usage, warnings: [] };
    },
  });
  const agent = new Agent({ id: "t", name: "t", instructions: "t", model, tools: automatioTools(options(calls, { success: true, data: { results: [{ title: "a", url: "u" }] } })) });
  const { text } = await agent.generate("go");
  assert.equal(text, "done");
  assert.deepEqual(calls, [{ query: "x" }]);
  assert.match(JSON.stringify(prompts[1]), /"title":"a"/);
});

test("input that does not fit the schema is not sent", async () => {
  const calls = [];
  const { automatioReadPage } = automatioTools(options(calls, {}));
  const result = await automatioReadPage.execute({ url: "not an address" }, {});
  assert.ok(result.error);
  assert.equal(calls.length, 0);
});
