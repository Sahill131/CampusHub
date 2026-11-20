const API = "/api";

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("campushub-token");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const body = await response.text();
  let data: unknown;
  if (body.trim()) {
    try {
      data = JSON.parse(body);
    } catch {
      if (!response.ok) {
        throw new Error(
          `The API returned an invalid response (HTTP ${response.status}). Check that the backend is running and inspect its terminal logs.`
        );
      }
      throw new Error("The server returned an invalid response. Please try again.");
    }
  } else {
    if (!response.ok) {
      throw new Error(
        `The API returned an empty response (HTTP ${response.status}). Check that the backend is running and inspect its terminal logs.`
      );
    }
    throw new Error("The server returned an empty response. Please try again.");
  }

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "message" in data && typeof data.message === "string"
        ? data.message
        : "Request failed.";
    throw new Error(message);
  }
  return data as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Request failed.";
}
