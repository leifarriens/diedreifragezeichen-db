export type ApiErrorCode = "http" | "invalid-response" | "network";
export type ApiFetch = (url: string, options: RequestInit) => Promise<Response>;
type ErrorConstructor = new (
  message: string,
  code: ApiErrorCode,
  status?: number,
  options?: ErrorOptions,
) => Error;

export function normalizeBaseUrl(
  baseUrl: string,
  name: string,
  allowSameOrigin = false,
): string {
  if (allowSameOrigin && baseUrl === "") return "";
  const url = new URL(baseUrl);
  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new TypeError(
      `${name} API base URL must be an HTTP(S) URL without credentials, query, or fragment`,
    );
  }
  return url.toString().replace(/\/+$/, "");
}

export async function requestJson(
  fetch: ApiFetch,
  url: string,
  signal: AbortSignal | undefined,
  name: string,
  ErrorType: ErrorConstructor,
  invalidJsonMessage: string,
): Promise<{ payload: unknown; status: number }> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      method: "GET",
      ...(signal && { signal }),
    });
  } catch (cause) {
    if (isCancellation(cause, signal)) throw cause;
    throw new ErrorType(`${name} API request failed`, "network", undefined, {
      cause,
    });
  }
  if (!response.ok)
    throw new ErrorType(
      `${name} API responded with HTTP ${String(response.status)}`,
      "http",
      response.status,
    );
  try {
    const payload: unknown = await response.json();
    return { payload, status: response.status };
  } catch (cause) {
    if (isCancellation(cause, signal)) throw cause;
    throw new ErrorType(
      invalidJsonMessage,
      "invalid-response",
      response.status,
      { cause },
    );
  }
}

function isCancellation(cause: unknown, signal?: AbortSignal): boolean {
  return (
    !!signal?.aborted ||
    (cause instanceof Error &&
      (cause.name === "AbortError" || cause.name === "TimeoutError"))
  );
}
