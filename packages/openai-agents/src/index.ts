import { type FunctionTool, tool } from "@openai/agents";
import { AutomatioError } from "automatio";
import { type AgentTool, type AgentToolsOptions, agentTools } from "automatio/tools";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;
export type AutomatioTool = FunctionTool<any, any, string>;

function wrap<Input extends object, Output>({
  name,
  description,
  inputSchema,
  execute,
}: AgentTool<Input, Output>): AutomatioTool {
  return tool({
    name,
    description,
    parameters: { ...inputSchema, additionalProperties: true as const },
    strict: false,
    execute: async (input, _context, details) =>
      JSON.stringify(
        await execute(input as Input, { signal: details?.signal })
      ),
    // The model reads why a call was refused and what fixes it.
    errorFunction: (_context, error) => {
      if (error instanceof AutomatioError) {
        return error.message;
      }
      throw error;
    },
  }) as AutomatioTool;
}

/** Gives a goal to a separate Automatio agent and waits for its written result. */
export const automatioRunTask = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).runTask);
/** Searches the web. */
export const automatioSearch = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).search);
/** Reads one page as Markdown. */
export const automatioReadPage = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).readPage);
/** Takes a picture of a page and returns a link to it. */
export const automatioScreenshot = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).screenshot);

/** All four tools. */
export function automatioTools(
  options?: AutomatioToolsOptions
): AutomatioTool[] {
  return [
    automatioRunTask(options),
    automatioSearch(options),
    automatioReadPage(options),
    automatioScreenshot(options),
  ];
}
