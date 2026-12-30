import assert from "node:assert/strict";
import { test } from "node:test";
import { automatioRunTask, automatioTools } from "../dist/index.js";

function fake(...answers) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), body: init.body && JSON.parse(init.body) });
    const [status, body] = answers[Math.min(calls.length, answers.length) - 1];
    return new Response(JSON.stringify(body), { status });
  };
  return { calls, options: { apiKey: "aut_test_FAKE_key", fetch, pollMs: 1 } };
}

test("a tool call from a model becomes a tool message with the result", async () => {
  const { options, calls } = fake([200, { success: true, data: { results: [{ title: "a", url: "u" }] } }]);
  const search = automatioTools(options).find((tool) => tool.name === "automatio_search");
  const message = await search.invoke({ type: "tool_call", id: "call_1", name: search.name, args: { query: "heat pumps", country: "de" } });
  assert.equal(message.tool_call_id, "call_1");
  assert.deepEqual(JSON.parse(message.content), [{ title: "a", url: "u" }]);
  assert.deepEqual(calls[0].body, { query: "heat pumps", country: "de" });
});

test("a task is started and waited for", async () => {
  const { options } = fake([202, { jobId: "j" }], [200, { status: "running" }], [200, { status: "completed", result: "Three." }]);
  assert.equal(JSON.parse(await automatioRunTask(options).invoke({ goal: "x" })).result, "Three.");
});

test("input that does not fit the schema is refused before anything is sent", async () => {
  const { options, calls } = fake([200, {}]);
  for (const tool of automatioTools(options)) await assert.rejects(tool.invoke({}));
  assert.equal(calls.length, 0);
});
