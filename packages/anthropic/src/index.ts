import { betaTool } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import type { BetaRunnableTool } from "@anthropic-ai/sdk/lib/tools/BetaRunnableTool";
import { type AgentTool, type AgentToolsOptions, agentTools } from "automatio/tools";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;
export type AutomatioTool = BetaRunnableTool<any>;

// When a call is refused, the tool runner gives the model the message of the error, which says what fixes it.
const wrap = <Input extends object, Output>({
  name,
  description,
  inputSchema,
  execute,
}: AgentTool<Input, Output>): AutomatioTool =>
  betaTool({
    name,
    description,
    inputSchema,
    run: async (input, context) =>
      JSON.stringify(
        await execute(input as Input, { signal: context?.signal ?? undefined })
      ),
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
