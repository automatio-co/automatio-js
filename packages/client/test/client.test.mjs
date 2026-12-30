import assert from "node:assert/strict";
import { test } from "node:test";
import { Automatio, AutomatioError } from "../dist/index.js";
import { agentTools } from "../dist/tools.js";

const KEY = "aut_test_FAKE_key";
/** A client whose calls get these answers, the last one again and again. */
function fake(...answers) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url: String(url), ...init, body: init.body && JSON.parse(init.body) });
    const next = answers[Math.min(calls.length, answers.length) - 1];
    if (next instanceof Error) throw next;
    const [status, body, headers] = next;
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers });
  };
  return { client: new Automatio({ apiKey: KEY, fetch }), calls, options: { apiKey: KEY, fetch } };
}

test("runTask starts one task, waits for it and returns the result", async () => {
  const { client, calls } = fake([202, { jobId: "job/1" }], [200, { status: "running" }], [200, { status: "completed", result: "Three.", creditsSpent: 9 }]);
  const task = await client.runTask({ goal: "How many?" }, { pollMs: 1 });
  assert.deepEqual(task, { id: "job/1", status: "completed", result: "Three.", creditsSpent: 9 });
  assert.equal(calls[0].url, "https://automatio.ai/api/v1/agent");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].headers.authorization, `Bearer ${KEY}`);
  assert.equal(calls[0].redirect, "error");
  assert.deepEqual(Object.keys(calls[0].body), ["goal", "idempotencyKey"]);
  assert.equal(calls[1].url, "https://automatio.ai/api/v1/agent/job%2F1");
  assert.equal(calls[1].method, "GET");
});

test("a start that is repeated after a network failure keeps its key", async () => {
  const { client, calls } = fake(new TypeError("reset"), [202, { jobId: "a" }]);
  await client.startTask({ goal: "x" });
  assert.equal(calls[0].body.idempotencyKey, calls[1].body.idempotencyKey);
  await client.startTask({ goal: "x" });
  assert.notEqual(calls[2].body.idempotencyKey, calls[0].body.idempotencyKey);
});

test("your own idempotency key, model and conversation are sent", async () => {
  const { client, calls } = fake([202, { jobId: "a" }]);
  const input = { goal: "x", idempotencyKey: "order-7", model: "m", conversationId: "c" };
  await client.startTask(input);
  assert.deepEqual(calls[0].body, input);
});

test("a task longer than the wait comes back running", async () => {
  const { client } = fake([202, { jobId: "slow" }], [200, { status: "running" }]);
  const task = await client.runTask({ goal: "x" }, { maxWaitMs: 5, pollMs: 10 });
  assert.deepEqual(task, { id: "slow", status: "running", result: null, creditsSpent: 0 });
});

test("a signal stops the wait", async () => {
  const { client } = fake([200, { status: "running" }]);
  const stop = new AbortController();
  setTimeout(() => stop.abort(new Error("stopped")), 20);
  await assert.rejects(client.waitForTask("a", { pollMs: 60_000, signal: stop.signal }), /stopped/);
});

test("a refusal says what fixes it, and is not repeated", async () => {
  const { client, calls } = fake([402, { error: "Out of credits.", remedy: { action: "Add credits.", url: "https://automatio.ai/pricing" } }]);
  await assert.rejects(client.search({ query: "x" }), (error) => {
    assert.ok(error instanceof AutomatioError);
    assert.equal(error.status, 402);
    assert.equal(error.message, "Automatio (402): Out of credits. Add credits. https://automatio.ai/pricing");
    return true;
  });
  assert.equal(calls.length, 1);
});

test("a data call that failed on the server is not repeated, so it is never paid twice", async () => {
  const { client, calls } = fake([500, { error: "Broken." }]);
  await assert.rejects(client.readPage("https://example.com"), /500/);
  assert.equal(calls.length, 1);
});

test("429 waits as long as the server says, then tries again", async () => {
  const { client, calls } = fake([429, { error: "Slow down." }, { "retry-after": "0.01" }], [200, { success: true, data: { results: [{ title: "a", url: "u", content: "" }] } }]);
  assert.deepEqual(await client.search({ query: "x" }), [{ title: "a", url: "u" }]);
  assert.equal(calls.length, 2);
});

test("an answer that is not JSON still gives a readable error", async () => {
  const { client } = fake([502, "<html>Bad gateway</html>"]);
  await assert.rejects(client.screenshot({ url: "https://example.com" }), /Automatio \(502\): The call was refused\./);
});

test("a tool that says it failed is an error", async () => {
  const { client } = fake([200, { success: false, error: "The page did not open." }]);
  await assert.rejects(client.readPage("https://example.com"), /The page did not open\./);
});

test("without a key nothing is sent", async () => {
  const { calls, options } = fake([200, {}]);
  await assert.rejects(new Automatio({ ...options, apiKey: " " }).me(), /Create a key at/);
  assert.equal(calls.length, 0);
});

test("the tools for a model call the same client", async () => {
  const { options, calls } = fake([200, { success: true, data: { screenshotUrl: "s", title: "t", expiresAt: "e", url: "u" } }]);
  const tools = agentTools(options);
  assert.deepEqual(Object.values(tools).map((tool) => tool.name), ["automatio_run_task", "automatio_search", "automatio_read_page", "automatio_screenshot"]);
  assert.deepEqual(await tools.screenshot.execute({ url: "https://example.com", device: "mobile" }), { screenshotUrl: "s", title: "t", expiresAt: "e" });
  assert.deepEqual(calls[0].body, { url: "https://example.com", device: "mobile" });
  for (const tool of Object.values(tools)) {
    for (const name of tool.inputSchema.required) assert.ok(tool.inputSchema.properties[name]);
  }
});
