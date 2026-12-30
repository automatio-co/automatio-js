# Automatio toolkit for VoltAgent

A [VoltAgent](https://voltagent.dev) toolkit that gives a task to a separate [Automatio](https://automatio.ai) agent, searches the web, reads a page and takes a screenshot.

```bash
npm install @automatio-ai/voltagent @voltagent/core ai zod
```

Create an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY`. For tasks, switch on agent runs for the key.

```ts
import { Agent } from "@voltagent/core";
import { automatioToolkit } from "@automatio-ai/voltagent";

const agent = new Agent({
  name: "Researcher",
  instructions: "Answer with sources.",
  model: "anthropic/claude-sonnet-5.6",
  toolkits: [automatioToolkit()],
});

const { text } = await agent.generateText("Which three heat pump makers led the German market in 2025? Name your sources.");
```

| Tool | What it does | Returns |
|---|---|---|
| `automatio_run_task` | Gives a goal to a separate agent, which searches and reads in its own context | `id`, `status`, `result`, `creditsSpent` |
| `automatio_search` | Searches the web | `title`, `url`, `description`, `date` of each page |
| `automatio_read_page` | Reads one page | `url`, `title`, `content` as Markdown |
| `automatio_screenshot` | Takes a picture of a page | `screenshotUrl`, `title`, `expiresAt` |

A task can take several minutes. With `{ maxWaitMs: 120_000 }` the tool stops waiting after two minutes; the task keeps running and comes back with the status `running` and its `id`.

Every tool takes `{ apiKey }` when the key is not in the environment. Calls spend credits of the key's owner; prices are in the [API documentation](https://automatio.ai/api-docs).

Source and issues: [automatio-co/automatio-js](https://github.com/automatio-co/automatio-js). MIT licence. Not made by the makers of VoltAgent.
