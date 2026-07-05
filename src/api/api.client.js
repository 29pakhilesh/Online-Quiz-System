export async function apiClient(path, method = "GET", body, token) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });

    const raw = await res.text();
    const data = raw ? JSON.parse(raw) : {};
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Request timed out. Ensure backend server is running.");
    }
    if (err instanceof SyntaxError) {
      throw new Error("Unexpected server response. Please restart frontend/backend.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
