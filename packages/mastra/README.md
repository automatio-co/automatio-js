# Automatio tools for Mastra

Tools for [Mastra](https://mastra.ai) that give a task to a separate [Automatio](https://automatio.ai) agent, search the web, read a page and take a screenshot.

```bash
npm install @automatio-ai/mastra @mastra/core zod
```

Create an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY`. For tasks, switch on agent runs for the key.

```ts
import { Agent } from "@mastra/core/agent";
import { automatioRunTask, automatioSearch } from "@automatio-ai/mastra";

const agent = new Agent({
  id: "researcher",
  name: "Researcher",
  instructions: "Answer with sources.",
  model: "anthropic/claude-sonnet-5.6",
  tools: { runTask: automatioRunTask(), search: automatioSearch() },
});

const { text } = await agent.generate("Which three heat pump makers led the German market in 2025? Name your sources.");
```

| Tool | What it does | Returns |
|---|---|---|
| `automatioRunTask()` | Gives a goal to a separate agent, which searches and reads in its own context | `id`, `status`, `result`, `creditsSpent` |
| `automatioSearch()` | Searches the web | `title`, `url`, `description`, `date` of each page |
| `automatioReadPage()` | Reads one page | `url`, `title`, `content` as Markdown |
| `automatioScreenshot()` | Takes a picture of a page | `screenshotUrl`, `title`, `expiresAt` |

`automatioTools()` returns all four, by name. `automatioSearch()` returns its list as `results`.

A task can take several minutes. With `{ maxWaitMs: 120_000 }` the tool stops waiting after two minutes; the task keeps running and comes back with the status `running` and its `id`.

Every tool takes `{ apiKey }` when the key is not in the environment. Calls spend credits of the key's owner; prices are in the [API documentation](https://automatio.ai/api-docs).

Source and issues: [automatio-co/automatio-js](https://github.com/automatio-co/automatio-js). MIT licence. Not made by the makers of Mastra.
