import { type JSONSchema, type ServerTool, toolDefinition } from "@tanstack/ai";
import { type AgentTool, type AgentToolsOptions, agentTools } from "automatio/tools";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;
export type AutomatioTool = ServerTool<JSONSchema>;

// When a call is refused, TanStack AI gives the model the message of the error, which says what fixes it.
const wrap = <Input extends object, Output>(
  { name, description, inputSchema, execute }: AgentTool<Input, Output>,
  replay?: "safe"
): AutomatioTool =>
  toolDefinition({
    name,
    description,
    inputSchema: inputSchema as JSONSchema,
    replay,
  }).server((input, context) =>
    execute(input as Input, { signal: context?.abortSignal })
  ) as AutomatioTool;

/** Gives a goal to a separate Automatio agent and waits for its written result. */
export const automatioRunTask = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).runTask);
/** Searches the web. */
export const automatioSearch = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).search, "safe");
/** Reads one page as Markdown. */
export const automatioReadPage = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).readPage, "safe");
/** Takes a picture of a page and returns a link to it. */
export const automatioScreenshot = (options?: AutomatioToolsOptions) =>
  wrap(agentTools(options).screenshot, "safe");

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
