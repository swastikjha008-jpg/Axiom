import type { NextRequest } from "next/server";

const sessionId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const resultParts = new Set(["events", "report", "sources", "claims", "graph"]);

function allows(method: string, [root, id, part, extra]: string[]) {
  if (extra) return false;
  if (root === "health") return !id && method === "GET";
  if (root !== "research") return false;
  if (!id) return method === "GET" || method === "POST";
  if (!sessionId.test(id)) return false;
  if (!part) return method === "GET" || method === "PATCH" || method === "DELETE";
  return method === "GET" ? resultParts.has(part) : method === "POST" && (part === "cancel" || part === "retry");
}

async function forward(request: NextRequest, context: RouteContext<"/api/axiom/[...path]">) {
  const { path } = await context.params;
  const method = request.method;
  if (!allows(method, path)) return Response.json({ detail: "Endpoint unavailable." }, { status: 404 });

  // This workspace uses a single upstream identity. Keep browser requests same-origin.
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if ((site && site !== "same-origin" && site !== "none") || (origin && URL.canParse(origin) && new URL(origin).host !== host) || origin === "null") {
    return Response.json({ detail: "Origin not allowed." }, { status: 403 });
  }

  const headers = new Headers();
  const apiKey = process.env.AXIOM_BACKEND_API_KEY;
  if (apiKey) headers.set("X-API-Key", apiKey);
  const lastEvent = request.headers.get("last-event-id");
  if (lastEvent) headers.set("Last-Event-ID", lastEvent);
  const body = method === "POST" || method === "PATCH";
  if (body) headers.set("Content-Type", "application/json");

  try {
    const target = new URL(`/${path.join("/")}`, process.env.AXIOM_BACKEND_URL || "http://127.0.0.1:8000");
    target.search = request.nextUrl.search;
    const isStream = path[2] === "events";
    const response = await fetch(target, {
      method,
      headers,
      body: body ? await request.text() : undefined,
      signal: isStream ? request.signal : AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
      redirect: "error",
      cache: "no-store",
    });
    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    const contentType = response.headers.get("content-type");
    if (contentType) responseHeaders.set("Content-Type", contentType);
    if (isStream) responseHeaders.set("X-Accel-Buffering", "no");
    return new Response(response.body, { status: response.status, headers: responseHeaders });
  } catch {
    return Response.json({ detail: "Axiom could not reach the research backend. Check that it is running and try again." }, { status: 503 });
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
