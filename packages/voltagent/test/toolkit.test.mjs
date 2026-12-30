import assert from "node:assert/strict";
import { test } from "node:test";
import { Agent } from "@voltagent/core";
import { MockLanguageModelV3 } from "ai/test";
import { automatioToolkit } from "../dist/index.js";

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };

test("a VoltAgent agent calls the search and reads the result", async () => {
  const calls = [];
  const prompts = [];
  const model = new MockLanguageModelV3({
    doGenerate: async ({ prompt }) => {
      prompts.push(prompt);
      return prompts.length === 1
        ? { content: [{ type: "tool-call", toolCallId: "1", toolName: "automatio_search", input: JSON.stringify({ query: "x" }) }], finishReason: { unified: "tool-calls", raw: "tool" }, usage, warnings: [] }
        : { content: [{ type: "text", text: "done" }], finishReason: { unified: "stop", raw: "stop" }, usage, warnings: [] };
    },
  });
  const fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ success: true, data: { results: [{ title: "a", url: "u" }] } }));
  };
  const agent = new Agent({ name: "t", instructions: "t", model, toolkits: [automatioToolkit({ apiKey: "aut_test_FAKE_key", fetch })] });
  const { text } = await agent.generateText("go");
  assert.equal(text, "done");
  assert.deepEqual(calls, [{ query: "x" }]);
  assert.match(JSON.stringify(prompts[1]), /"title":"a"/);
});
