const BASE_URL = "https://automatio.ai/api/v1";
const KEYS_URL = "https://automatio.ai/integrations?tab=api-keys";
const REQUEST_TIMEOUT_MS = 90_000;
const MAX_TRIES = 3;

export interface AutomatioOptions {
  /** An Automatio API key. Default: the environment variable AUTOMATIO_API_KEY. */
  apiKey?: string;
  /** Replaces the global `fetch`, for a proxy or a test. */
  fetch?: typeof globalThis.fetch;
}

export interface CallOptions {
  /** Stops the call, or the wait for a task. A task that has started keeps running. */
  signal?: AbortSignal;
}

export interface TaskInput {
  /** What the agent should do, in plain words. */
  goal: string;
  /** The id of an earlier task, to continue its conversation. */
  conversationId?: string;
  /** A model id from https://automatio.ai/api/v1/catalog. Default: the model of the key's owner. */
  model?: string;
  /** Your own name for this task. The same value again returns the same task. Default: a new value for each call. */
  idempotencyKey?: string;
}

export type TaskStatus =
  | "running"
  | "awaiting_input"
  | "completed"
  | "failed"
  | "cancelled";

export interface Task {
  id: string;
  status: TaskStatus;
  /** The written result, once there is one. */
  result: string | null;
  creditsSpent: number;
}

export interface WaitOptions extends CallOptions {
  /** How long to wait, in milliseconds. After that the task is returned as it is and keeps running. Default: 10 minutes. */
  maxWaitMs?: number;
  /** Time between two looks at the task, in milliseconds. Default: 4 seconds. */
  pollMs?: number;
}

export interface SearchInput {
  query: string;
  /** Two-letter country code for local results, for example "de". */
  country?: string;
  /** Two-letter language code of the results, for example "en". */
  language?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  description?: string;
  date?: string;
}

export interface Page {
  url: string;
  title?: string;
  /** The main content as Markdown. */
  content: string;
}

export interface ScreenshotInput {
  url: string;
  device?: "desktop" | "tablet" | "mobile";
  /** The whole page and not only the first screen. */
  fullPage?: boolean;
}

export interface Screenshot {
  screenshotUrl: string;
  title?: string;
  /** When the link stops working. */
  expiresAt?: string;
}

/** A refused or failed call. The message says what to do about it. */
export class AutomatioError extends Error {
  /** The HTTP status, or undefined when no answer came. */
  readonly status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AutomatioError";
    this.status = status;
  }
}

export class Automatio {
  readonly #apiKey: string | undefined;
  readonly #fetch: typeof globalThis.fetch | undefined;

  constructor(options: AutomatioOptions = {}) {
    this.#apiKey = options.apiKey;
    this.#fetch = options.fetch;
  }

  /** Starts a task and returns its id at once. Read it with `getTask` or `waitForTask`. */
  async startTask(
    { goal, conversationId, model, idempotencyKey }: TaskInput,
    { signal }: CallOptions = {}
  ): Promise<string> {
    const started = await this.#request<{ jobId?: unknown }>("/agent", {
      // One key for this call, so a repeat after a network failure returns the same task.
      body: {
        goal,
        conversationId,
        model,
        idempotencyKey: idempotencyKey ?? `js-${crypto.randomUUID()}`,
      },
      signal,
    });
    if (typeof started.jobId !== "string" || !started.jobId) {
      throw new AutomatioError("Automatio returned an answer without a task id.");
    }
    return started.jobId;
  }

  /** The status of a task and, once it has ended, its result. */
  async getTask(id: string, { signal }: CallOptions = {}): Promise<Task> {
    const task = await this.#request<{
      status: TaskStatus;
      result?: string | null;
      creditsSpent?: number;
    }>(`/agent/${encodeURIComponent(id)}`, { signal });
    return {
      id,
      status: task.status,
      result: task.result ?? null,
      creditsSpent: task.creditsSpent ?? 0,
    };
  }

  /** Waits until a task stops running or the wait is over. */
  async waitForTask(
    id: string,
    { maxWaitMs = 600_000, pollMs = 4000, signal }: WaitOptions = {}
  ): Promise<Task> {
    const deadline = Date.now() + maxWaitMs;
    for (;;) {
      const task = await this.getTask(id, { signal });
      if (task.status !== "running" || Date.now() + pollMs > deadline) {
        return task;
      }
      await wait(pollMs, signal);
    }
  }

  /** Starts a task and waits for it. Look at `status`: a long task can come back still running. */
  async runTask(input: TaskInput, options: WaitOptions = {}): Promise<Task> {
    return this.waitForTask(await this.startTask(input, options), options);
  }

  /** Searches the web. */
  async search(
    input: SearchInput,
    options: CallOptions = {}
  ): Promise<SearchResult[]> {
    const data = await this.#tool<{ results?: SearchResult[] }>(
      "web_search",
      input,
      options
    );
    return (data.results ?? []).map(({ title, url, description, date }) => ({
      title,
      url,
      ...(description && { description }),
      ...(date && { date }),
    }));
  }

  /** Reads one page as Markdown. */
  async readPage(url: string, options: CallOptions = {}): Promise<Page> {
    const page = await this.#tool<Page>("web_read_url", { url }, options);
    return { url: page.url, title: page.title, content: page.content };
  }

  /** Takes a picture of a page and returns a link to it. */
  async screenshot(
    input: ScreenshotInput,
    options: CallOptions = {}
  ): Promise<Screenshot> {
    const shot = await this.#tool<Screenshot>("web_screenshot", input, options);
    return {
      screenshotUrl: shot.screenshotUrl,
      title: shot.title,
      expiresAt: shot.expiresAt,
    };
  }

  /** The key's name, what it may do and its limits. Free, so it is the call that tests a key. */
  me(options: CallOptions = {}): Promise<Record<string, unknown>> {
    return this.#request("/me", options);
  }

  async #tool<T>(
    name: string,
    input: object,
    { signal }: CallOptions
  ): Promise<T> {
    const answer = await this.#request<{
      success?: boolean;
      data?: T;
      error?: string;
    }>(`/tools/${name}`, { body: input, signal, repeatable: false });
    if (answer.success === false || !answer.data) {
      throw new AutomatioError(
        answer.error ?? "Automatio returned an answer without data."
      );
    }
    return answer.data;
  }

  async #request<T>(
    path: string,
    {
      body,
      signal,
      repeatable = true,
    }: {
      body?: object;
      signal?: AbortSignal;
      /** False for a call that costs credits each time: it is repeated only when it was refused before it ran (429). */
      repeatable?: boolean;
    }
  ): Promise<T> {
    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
    const key = (this.#apiKey ?? env?.AUTOMATIO_API_KEY ?? "").trim();
    if (!key) {
      throw new AutomatioError(
        `Set AUTOMATIO_API_KEY or pass apiKey. Create a key at ${KEYS_URL}`
      );
    }
    const send = this.#fetch ?? globalThis.fetch;
    for (let attempt = 1; ; attempt++) {
      const last = attempt >= MAX_TRIES;
      let response: Response;
      try {
        const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
        response = await send(BASE_URL + path, {
          method: body ? "POST" : "GET",
          headers: {
            authorization: `Bearer ${key}`,
            accept: "application/json",
            ...(body && { "content-type": "application/json" }),
          },
          ...(body && { body: JSON.stringify(body) }),
          // The key goes to automatio.ai only.
          redirect: "error",
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
      } catch (error) {
        signal?.throwIfAborted();
        if (last || !repeatable) {
          throw new AutomatioError(
            `Could not reach Automatio: ${error instanceof Error ? error.message : "network error"}`
          );
        }
        await wait(attempt * 1000, signal);
        continue;
      }
      if (response.ok) {
        return (await response.json()) as T;
      }
      const again =
        response.status === 429 || (repeatable && response.status >= 500);
      if (!again || last) {
        throw new AutomatioError(await refusal(response), response.status);
      }
      const seconds = Number(response.headers.get("retry-after"));
      await wait(
        seconds > 0 ? Math.min(seconds, 60) * 1000 : attempt * 1000,
        signal
      );
    }
  }
}

async function refusal(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
    remedy?: { action?: unknown; url?: unknown };
  } | null;
  const said =
    typeof body?.error === "string" ? body.error : "The call was refused.";
  const fix = [body?.remedy?.action, body?.remedy?.url].filter(
    (part) => typeof part === "string"
  );
  return [`Automatio (${response.status}): ${said}`, ...fix].join(" ");
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const stop = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal?.addEventListener("abort", stop, { once: true });
  });
}
