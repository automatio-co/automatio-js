import assert from "node:assert/strict";
import { test } from "node:test";
import { genkit } from "genkit";
import automatio, { automatioTools } from "../dist/index.js";

function setup(plugins) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ success: true, data: { results: [{ title: "a", url: "u" }] } }));
  };
  const options = { apiKey: "aut_test_FAKE_key", fetch };
  const ai = genkit({ plugins: plugins(options) });
  let seen;
  const model = ai.defineModel({ name: "scripted", supports: { tools: true } }, async (request) => {
    const back = request.messages.at(-1).content.find((part) => part.toolResponse);
    seen ??= request.tools;
    return back
      ? { message: { role: "model", content: [{ text: JSON.stringify(back.toolResponse.output) }] }, finishReason: "stop" }
      : { message: { role: "model", content: [{ toolRequest: { name: request.tools[0].name === "search" ? "search" : "automatio_search", ref: "1", input: { query: "x" } } }] }, finishReason: "stop" };
  });
  return { ai, model, options, calls, tools: () => seen };
}

test("the plugin registers the tools and a model calls one by name", async () => {
  const { ai, model, calls, tools } = setup((options) => [automatio(options)]);
  const { text } = await ai.generate({ model, prompt: "go", tools: ["automatio/search"] });
  assert.deepEqual(JSON.parse(text), [{ title: "a", url: "u" }]);
  assert.deepEqual(calls, [{ query: "x" }]);
  assert.deepEqual(tools()[0].inputSchema.required, ["query"]);
});

test("without the plugin, automatioTools gives the tools of one instance", async () => {
  const { ai, model, options } = setup(() => []);
  const tools = automatioTools(ai, options);
  assert.equal(tools.length, 4);
  const { text } = await ai.generate({ model, prompt: "go", tools });
  assert.deepEqual(JSON.parse(text), [{ title: "a", url: "u" }]);
});
