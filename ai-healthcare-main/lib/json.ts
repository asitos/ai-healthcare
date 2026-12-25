/** Safely parse JSON text, returning undefined on malformed input. */
export function safeJsonParse(raw: string | null | undefined): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

/** Read and validate a JSON fetch response without throwing raw SyntaxError on non-JSON bodies. */
export async function readJson<T>(
  response: Response,
  fallbackError: string,
): Promise<T> {
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error(fallbackError);
  }
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof (data as { error?: unknown }).error === "string"
        ? (data as { error: string }).error
        : fallbackError;
    throw new Error(message);
  }
  return data as T;
}
