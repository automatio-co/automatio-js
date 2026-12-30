import {
  Automatio,
  type AutomatioOptions,
  type CallOptions,
  type Page,
  type Screenshot,
  type ScreenshotInput,
  type SearchInput,
  type SearchResult,
  type Task,
  type WaitOptions,
} from "./index.ts";

/** One tool for a model: its name, its description, its input as JSON Schema, and the call. */
export interface AgentTool<Input, Output> {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, Record<string, unknown>>;
    required: string[];
    additionalProperties: false;
  };
  execute: (input: Input, options?: CallOptions) => Promise<Output>;
}

export interface AgentToolsOptions
  extends AutomatioOptions,
    Pick<WaitOptions, "maxWaitMs" | "pollMs"> {}

export interface AgentTools {
  runTask: AgentTool<{ goal: string }, Task>;
  search: AgentTool<SearchInput, SearchResult[]>;
  readPage: AgentTool<{ url: string }, Page>;
  screenshot: AgentTool<ScreenshotInput, Screenshot>;
}

const url = {
  type: "string",
  pattern: "^https?://",
  description: "The full address of the page.",
};

/** The four Automatio tools in a plain form that any model API or agent framework can take. */
export function agentTools(options: AgentToolsOptions = {}): AgentTools {
  const automatio = new Automatio(options);
  const { maxWaitMs, pollMs } = options;
  return {
    runTask: {
      name: "automatio_run_task",
      description:
        "Give a task to a separate agent and get its written result. It searches the web, opens pages and reads them in its own context. Suited to work that takes many searches and pages. It can take several minutes.",
      inputSchema: {
        type: "object",
        properties: {
          goal: {
            type: "string",
            minLength: 1,
            description:
              "What should be done, with every fact the agent needs. It does not see this conversation.",
          },
        },
        required: ["goal"],
        additionalProperties: false,
      },
      execute: ({ goal }, call) =>
        automatio.runTask({ goal }, { maxWaitMs, pollMs, ...call }),
    },
    search: {
      name: "automatio_search",
      description:
        "Search the web. Returns the title, address and a short preview of each page.",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            minLength: 1,
            description: "The words to search for.",
          },
          country: {
            type: "string",
            pattern: "^[A-Za-z]{2}$",
            description:
              "Two-letter country code for local results, for example de.",
          },
        },
        required: ["query"],
        additionalProperties: false,
      },
      execute: ({ query, country }, call) =>
        automatio.search({ query, ...(country && { country }) }, call),
    },
    readPage: {
      name: "automatio_read_page",
      description:
        "Read one web page. Returns its title and main content as Markdown.",
      inputSchema: {
        type: "object",
        properties: { url },
        required: ["url"],
        additionalProperties: false,
      },
      execute: (input, call) => automatio.readPage(input.url, call),
    },
    screenshot: {
      name: "automatio_screenshot",
      description:
        "Take a screenshot of a web page. Returns a link to the picture and when the link stops working.",
      inputSchema: {
        type: "object",
        properties: {
          url,
          device: { type: "string", enum: ["desktop", "tablet", "mobile"] },
          fullPage: {
            type: "boolean",
            description: "The whole page and not only the first screen.",
          },
        },
        required: ["url"],
        additionalProperties: false,
      },
      execute: (input, call) => automatio.screenshot(input, call),
    },
  };
}
