export default async function handler(request, context) {
  const upstreamBase = process.env.DUCKDB_API_URL;
  const apiKey = process.env.DUCKDB_API_KEY;

  if (!upstreamBase || !apiKey) {
    return new Response(
      JSON.stringify({error: "DUCKDB_API_URL or DUCKDB_API_KEY is not configured"}),
      {status: 500, headers: {"content-type": "application/json"}}
    );
  }

  const incomingUrl = new URL(request.url);
  const functionPrefix = "/.netlify/functions/api";
  const path = incomingUrl.pathname.startsWith(functionPrefix)
    ? incomingUrl.pathname.slice(functionPrefix.length)
    : `/${context.params?.splat || ""}`;
  const upstreamUrl = new URL(
    `${path || "/"}${incomingUrl.search}`,
    `${upstreamBase.replace(/\/+$/, "")}/`
  );

  const headers = new Headers();
  headers.set("X-API-Key", apiKey);

  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  const init = {
    method: request.method,
    headers
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  const response = await fetch(upstreamUrl, init);
  const responseHeaders = new Headers();
  const responseType = response.headers.get("content-type");
  if (responseType) responseHeaders.set("content-type", responseType);

  return new Response(await response.arrayBuffer(), {
    status: response.status,
    headers: responseHeaders
  });
}
