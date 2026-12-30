import assert from "node:assert/strict";
import { test } from "node:test";
import { chat, EventType } from "@tanstack/ai";
import { BaseTextAdapter } from "@tanstack/ai/adapters";
import { automatioTools } from "../dist/index.js";

/** Calls one tool, then answers. */
class Scripted extends BaseTextAdapter {
  name = "scripted";
  requests = [];
  constructor(call) {
    super({}, "scripted");
    this.call = call;
  }
  async *chatStream({ messages, tools, runId = "run", threadId }) {
    this.requests.push({ messages: structuredClone(messages), tools });
    const first = this.requests.length === 1;
    yield { type: EventType.RUN_STARTED, runId, threadId };
    if (first) {
      const { name, input } = this.call;
      yield { type: EventType.TOOL_CALL_START, toolCallId: "call_1", toolCallName: name, toolName: name, index: 0 };
      yield { type: EventType.TOOL_CALL_ARGS, toolCallId: "call_1", delta: JSON.stringify(input) };
      yield { type: EventType.TOOL_CALL_END, toolCallId: "call_1", toolCallName: name, toolName: name, input };
    } else {
      yield { type: EventType.TEXT_MESSAGE_START, messageId: "m", role: "assistant" };
      yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId: "m", delta: "done" };
      yield { type: EventType.TEXT_MESSAGE_END, messageId: "m" };
    }
    yield { type: EventType.RUN_FINISHED, runId, threadId, finishReason: first ? "tool_calls" : "stop" };
  }
}

async function run(name, input, [status, body]) {
  const calls = [];
  const fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(body), { status });
  };
  const adapter = new Scripted({ name, input });
  const { text } = await chat({
    adapter,
    messages: [{ role: "user", content: "hi" }],
    tools: automatioTools({ apiKey: "aut_test_FAKE_key", fetch }),
    threadId: "test",
    stream: false,
  });
  return { calls, text, tools: adapter.requests[0].tools, seen: JSON.stringify(adapter.requests[1]?.messages) };
}

test("chat() calls the search and the model reads the result", async () => {
  const { calls, text, tools, seen } = await run("automatio_search", { query: "heat pumps" }, [
    200,
    { success: true, data: { results: [{ title: "Heat pump sales", url: "https://example.com" }] } },
  ]);
  assert.deepEqual(calls, [{ query: "heat pumps" }]);
  assert.equal(text, "done");
  assert.deepEqual(tools.map(({ name }) => name), [
    "automatio_run_task",
    "automatio_search",
    "automatio_read_page",
    "automatio_screenshot",
  ]);
  assert.match(seen, /Heat pump sales/);
});

test("the model reads why a call was refused", async () => {
  const { text, seen } = await run("automatio_read_page", { url: "https://example.com" }, [
    402,
    { error: "No credits left." },
  ]);
  assert.match(seen, /No credits left\./);
  assert.equal(text, "done");
});
