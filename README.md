# Automatio for JavaScript

Packages for the [Automatio](https://automatio.ai) API: give an AI agent a task, search the web, read a page, take a screenshot.

| Package | For |
|---|---|
| [`automatio`](packages/client) | The plain client, no dependencies |
| [`@automatio-ai/langchain`](packages/langchain) | LangChain.js and LangGraph |
| [`@automatio-ai/mastra`](packages/mastra) | Mastra |
| [`@automatio-ai/openai-agents`](packages/openai-agents) | OpenAI Agents SDK |
| [`genkitx-automatio`](packages/genkit) | Genkit |
| [`@automatio-ai/voltagent`](packages/voltagent) | VoltAgent |
| [`@automatio-ai/strands`](packages/strands) | Strands Agents (TypeScript) |
| [`@automatio-ai/tanstack-ai`](packages/tanstack-ai) | TanStack AI |
| [`@automatio-ai/anthropic`](packages/anthropic) | The tool runner of the Anthropic SDK |
| [`@automatio-ai/google-adk`](packages/google-adk) | Google Agent Development Kit (TypeScript) |
| [`@automatio-ai/ai-sdk`](https://github.com/automatio-co/automatio-ai-sdk) | AI SDK, in its own repository |

`npm ci && npm test` builds and tests all of them without a network (Node 22.13 or newer). `node packages/client/test/live.mjs <file with a task key> <file with a data key>` calls the live API.
