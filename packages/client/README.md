# Automatio for JavaScript

A small client for the [Automatio](https://automatio.ai) API: give an AI agent a task, search the web, read a page, take a screenshot. No dependencies. Works in Node 20 and newer.

```bash
npm install automatio
```

Create an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY`. For tasks, switch on agent runs for the key.

```ts
import { Automatio } from "automatio";

const automatio = new Automatio(); // reads AUTOMATIO_API_KEY, or pass { apiKey }

const task = await automatio.runTask({
  goal: "Which three heat pump makers led the German market in 2025? Name your sources.",
});
console.log(task.status, task.result);
```

| Method | What it does |
|---|---|
| `runTask({ goal })` | Starts a task and waits for its result |
| `startTask`, `getTask`, `waitForTask` | The same in steps: start, look, wait |
| `search({ query, country })` | Searches the web: title, address and a short preview of each page |
| `readPage(url)` | Reads one page as Markdown |
| `screenshot({ url, device, fullPage })` | Takes a picture of a page and returns a link to it |
| `me()` | What the key may do. Free, so it is the call that tests a key |

- **A task can take many minutes.** `runTask` waits up to 10 minutes (`{ maxWaitMs }`), then returns the task as it is. The task keeps running, and `waitForTask(id)` picks it up again. There is no call that cancels a task.
- **Look at `status`.** A task can also end as `failed`, `cancelled` or `awaiting_input` (the agent asked a question; answer it in a new task with `conversationId`).
- **A refused call throws an `AutomatioError`** with the HTTP status and a message that says what fixes it.
- **No double work.** A task start that is repeated after a network failure returns the same task. Search, read and screenshot are repeated only when they were refused before they ran.
- **Keep the key on a server.** Anyone who has it can spend the credits of its owner.

## Tools for a model

`automatio/tools` has the four calls with a name, a description and a JSON Schema, for any model API:

```ts
import { agentTools } from "automatio/tools";

const { search } = agentTools();
// search.name, search.description, search.inputSchema, await search.execute({ query: "heat pumps" })
```

Ready packages: [`@automatio-ai/ai-sdk`](https://www.npmjs.com/package/@automatio-ai/ai-sdk), [`@automatio-ai/langchain`](https://www.npmjs.com/package/@automatio-ai/langchain), [`@automatio-ai/mastra`](https://www.npmjs.com/package/@automatio-ai/mastra), [`@automatio-ai/openai-agents`](https://www.npmjs.com/package/@automatio-ai/openai-agents), [`@automatio-ai/voltagent`](https://www.npmjs.com/package/@automatio-ai/voltagent), [`@automatio-ai/strands`](https://www.npmjs.com/package/@automatio-ai/strands), [`@automatio-ai/anthropic`](https://www.npmjs.com/package/@automatio-ai/anthropic), [`@automatio-ai/google-adk`](https://www.npmjs.com/package/@automatio-ai/google-adk), [`genkitx-automatio`](https://www.npmjs.com/package/genkitx-automatio).

Calls spend credits of the key's owner; prices are in the [API documentation](https://automatio.ai/api-docs). MIT licence. Questions: support@automatio.ai
