import { type InvokableTool, type JSONSchema, type JSONValue, tool } from "@strands-agents/sdk";
import { type AgentTool, type AgentToolsOptions, agentTools } from "automatio/tools";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;
export type AutomatioTool = InvokableTool<unknown, JSONValue>;

// When a call is refused, Strands gives the model the message of the error, which says what fixes it.
const wrap = <Input extends object, Output>({
  name,
  description,
  inputSchema,
  execute,
}: AgentTool<Input, Output>): AutomatioTool =>
  tool({
    name,
    description,
    inputSchema: inputSchema as JSONSchema,
    callback: async (input, context) =>
      (await execute(input as Input, {
        signal: context?.cancelSignal,
      })) as JSONValue,
  });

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
