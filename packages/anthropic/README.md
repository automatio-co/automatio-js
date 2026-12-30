# Automatio tools for the Anthropic SDK

Tools for the tool runner of the [Anthropic TypeScript SDK](https://github.com/anthropics/anthropic-sdk-typescript) that give a task to a separate [Automatio](https://automatio.ai) agent, search the web, read a page and take a screenshot.

```bash
npm install @automatio-ai/anthropic @anthropic-ai/sdk
```

Create an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY`. For tasks, switch on agent runs for the key.

```ts
import Anthropic from "@anthropic-ai/sdk";
import { automatioRunTask, automatioSearch } from "@automatio-ai/anthropic";

const message = await new Anthropic().beta.messages.toolRunner({
  model: "claude-sonnet-5-6",
  max_tokens: 4096,
  messages: [{ role: "user", content: "Which three heat pump makers led the German market in 2025? Name your sources." }],
  tools: [automatioRunTask(), automatioSearch()],
});
console.log(message.content);
```

| Tool | What it does | Returns |
|---|---|---|
| `automatioRunTask()` | Gives a goal to a separate agent, which searches and reads in its own context | `id`, `status`, `result`, `creditsSpent` |
| `automatioSearch()` | Searches the web | `title`, `url`, `description`, `date` of each page |
| `automatioReadPage()` | Reads one page | `url`, `title`, `content` as Markdown |
| `automatioScreenshot()` | Takes a picture of a page | `screenshotUrl`, `title`, `expiresAt` |

`automatioTools()` returns all four. When a call is refused, the model reads the reason and what fixes it.

A task can take several minutes. With `{ maxWaitMs: 120_000 }` the tool stops waiting after two minutes; the task keeps running and comes back with the status `running` and its `id`.

Every tool takes `{ apiKey }` when the key is not in the environment. Calls spend credits of the key's owner; prices are in the [API documentation](https://automatio.ai/api-docs).

Source and issues: [automatio-co/automatio-js](https://github.com/automatio-co/automatio-js). MIT licence. Not made by the makers of the Anthropic SDK.
