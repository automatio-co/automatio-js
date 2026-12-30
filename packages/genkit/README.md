# Automatio plugin for Genkit

A [Genkit](https://genkit.dev) plugin with tools that give a task to a separate [Automatio](https://automatio.ai) agent, search the web, read a page and take a screenshot.

```bash
npm install genkitx-automatio genkit
```

Create an API key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys) and set it as `AUTOMATIO_API_KEY`. For tasks, switch on agent runs for the key.

```ts
import { googleAI } from "@genkit-ai/google-genai";
import { genkit } from "genkit";
import { automatio } from "genkitx-automatio";

const ai = genkit({ plugins: [googleAI(), automatio()] });

const { text } = await ai.generate({
  model: googleAI.model("gemini-flash-latest"),
  prompt: "Which three heat pump makers led the German market in 2025? Name your sources.",
  tools: ["automatio/run_task", "automatio/search"],
});
```

| Tool | What it does | Returns |
|---|---|---|
| `automatio/run_task` | Gives a goal to a separate agent, which searches and reads in its own context | `id`, `status`, `result`, `creditsSpent` |
| `automatio/search` | Searches the web | `title`, `url`, `description`, `date` of each page |
| `automatio/read_page` | Reads one page | `url`, `title`, `content` as Markdown |
| `automatio/screenshot` | Takes a picture of a page | `screenshotUrl`, `title`, `expiresAt` |

Without the plugin, `automatioTools(ai)` defines the same four tools on one Genkit instance and returns them.

A task can take several minutes. With `{ maxWaitMs: 120_000 }` the tool stops waiting after two minutes; the task keeps running and comes back with the status `running` and its `id`.

Every tool takes `{ apiKey }` when the key is not in the environment. Calls spend credits of the key's owner; prices are in the [API documentation](https://automatio.ai/api-docs).

Source and issues: [automatio-co/automatio-js](https://github.com/automatio-co/automatio-js). MIT licence. Not made by the makers of Genkit.
