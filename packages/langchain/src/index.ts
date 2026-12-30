import { type DynamicStructuredTool, tool } from "@langchain/core/tools";
import { type AgentTool, type AgentToolsOptions, agentTools } from "automatio/tools";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;

function wrap<Input extends object, Output>({
  name,
  description,
  inputSchema,
  execute,
}: AgentTool<Input, Output>): DynamicStructuredTool {
  // A string, because a tool message holds text: the model reads the result as JSON.
  return tool(
    async (input: unknown, config: { signal?: AbortSignal }) =>
      JSON.stringify(await execute(input as Input, { signal: config.signal })),
    { name, description, schema: inputSchema }
  ) as unknown as DynamicStructuredTool;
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
): DynamicStructuredTool[] {
  return [
    automatioRunTask(options),
    automatioSearch(options),
    automatioReadPage(options),
    automatioScreenshot(options),
  ];
}
