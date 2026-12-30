import type { Genkit, ToolAction } from "genkit";
import { type GenkitPlugin, genkitPlugin } from "genkit/plugin";
import { type AgentTool, type AgentToolsOptions, agentTools } from "automatio/tools";

export { AutomatioError } from "automatio";
export type AutomatioToolsOptions = AgentToolsOptions;

type AnyTool = AgentTool<never, unknown>;

function define(
  ai: Genkit,
  name: string,
  { description, inputSchema, execute }: AnyTool
): ToolAction {
  return ai.defineTool(
    { name, description, inputJsonSchema: inputSchema },
    (input, { abortSignal }) => execute(input as never, { signal: abortSignal })
  ) as unknown as ToolAction;
}

/** Defines the four Automatio tools on a Genkit instance and returns them. */
export function automatioTools(
  ai: Genkit,
  options?: AutomatioToolsOptions
): ToolAction[] {
  return Object.values(agentTools(options)).map((tool: AnyTool) =>
    define(ai, tool.name, tool)
  );
}

/** The same tools as a plugin: "automatio/run_task", "automatio/search", "automatio/read_page", "automatio/screenshot". */
export function automatio(options?: AutomatioToolsOptions): GenkitPlugin {
  return genkitPlugin("automatio", async (ai) => {
    for (const tool of Object.values(agentTools(options)) as AnyTool[]) {
      define(ai, tool.name.replace("automatio_", "automatio/"), tool);
    }
  });
}

export default automatio;
