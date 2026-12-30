import { FunctionTool } from "@google/adk";
import { type AgentToolsOptions, agentTools } from "automatio/tools";
import { z } from "zod";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;

// When a call is refused, ADK gives the model the message of the error, which says what fixes it.

const page = z.string().describe("The full address of the page.");

/** Gives a goal to a separate Automatio agent and waits for its written result. */
export function automatioRunTask(options?: AutomatioToolsOptions) {
  const { name, description, execute } = agentTools(options).runTask;
  return new FunctionTool({
    name,
    description,
    parameters: z.object({
      goal: z
        .string()
        .describe(
          "What should be done, with every fact the agent needs. It does not see this conversation."
        ),
    }),
    execute: (input, context) =>
      execute(input, { signal: context?.abortSignal }),
  });
}

/** Searches the web. */
export function automatioSearch(options?: AutomatioToolsOptions) {
  const { name, description, execute } = agentTools(options).search;
  return new FunctionTool({
    name,
    description,
    parameters: z.object({
      query: z.string().describe("The words to search for."),
      country: z
        .string()
        .optional()
        .describe("Two-letter country code for local results, for example de."),
    }),
    execute: async (input, context) => ({
      results: await execute(input, { signal: context?.abortSignal }),
    }),
  });
}

/** Reads one page as Markdown. */
export function automatioReadPage(options?: AutomatioToolsOptions) {
  const { name, description, execute } = agentTools(options).readPage;
  return new FunctionTool({
    name,
    description,
    parameters: z.object({ url: page }),
    execute: (input, context) =>
      execute(input, { signal: context?.abortSignal }),
  });
}

/** Takes a picture of a page and returns a link to it. */
export function automatioScreenshot(options?: AutomatioToolsOptions) {
  const { name, description, execute } = agentTools(options).screenshot;
  return new FunctionTool({
    name,
    description,
    parameters: z.object({
      url: page,
      device: z.enum(["desktop", "tablet", "mobile"]).optional(),
      fullPage: z
        .boolean()
        .optional()
        .describe("The whole page and not only the first screen."),
    }),
    execute: (input, context) =>
      execute(input, { signal: context?.abortSignal }),
  });
}

/** All four tools. */
export function automatioTools(options?: AutomatioToolsOptions) {
  return [
    automatioRunTask(options),
    automatioSearch(options),
    automatioReadPage(options),
    automatioScreenshot(options),
  ];
}
