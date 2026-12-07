/** Error shown to the user (safe message). */
export class CheckError extends Error {
  constructor(
    public code: "no_provider" | "quota" | "bad_output" | "busy" | "upstream",
    message: string,
  ) {
    super(message);
  }
}

/** Error from an AI provider, with the HTTP status when known. */
export class ProviderError extends Error {
  constructor(
    public provider: string,
    public status: number | undefined,
    message: string,
  ) {
    super(message);
  }
}

/** Busy / temporary errors worth retrying or switching provider for. */
export const isRetryable = (status?: number) => status === 429 || status === 500 || status === 503 || status === 504;
