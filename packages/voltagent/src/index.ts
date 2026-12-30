import { createTool, createToolkit, type Toolkit } from "@voltagent/core";
import { type AgentToolsOptions, agentTools } from "automatio/tools";
import { z } from "zod";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;

const page = z
  .string()
  .regex(/^https?:\/\//)
  .describe("The full address of the page.");

/** The four Automatio tools as a VoltAgent toolkit. */
export function automatioToolkit(options?: AutomatioToolsOptions): Toolkit {
  const { runTask, search, readPage, screenshot } = agentTools(options);
  return createToolkit({
    name: "automatio",
    description:
      "Give a task to a separate Automatio agent, search the web, read a page, take a screenshot.",
    tools: [
      createTool({
        name: runTask.name,
        description: runTask.description,
        parameters: z.object({
          goal: z
            .string()
            .min(1)
            .describe(
              "What should be done, with every fact the agent needs. It does not see this conversation."
            ),
        }),
        execute: (input, call) =>
          runTask.execute(input, { signal: call?.toolContext?.abortSignal }),
      }),
      createTool({
        name: search.name,
        description: search.description,
        parameters: z.object({
          query: z.string().min(1).describe("The words to search for."),
          country: z
            .string()
            .length(2)
            .optional()
            .describe(
              "Two-letter country code for local results, for example de."
            ),
        }),
        execute: (input, call) =>
          search.execute(input, { signal: call?.toolContext?.abortSignal }),
      }),
      createTool({
        name: readPage.name,
        description: readPage.description,
        parameters: z.object({ url: page }),
        execute: (input, call) =>
          readPage.execute(input, { signal: call?.toolContext?.abortSignal }),
      }),
      createTool({
        name: screenshot.name,
        description: screenshot.description,
        parameters: z.object({
          url: page,
          device: z.enum(["desktop", "tablet", "mobile"]).optional(),
          fullPage: z
            .boolean()
            .optional()
            .describe("The whole page and not only the first screen."),
        }),
        execute: (input, call) =>
          screenshot.execute(input, { signal: call?.toolContext?.abortSignal }),
      }),
    ],
  });
}
