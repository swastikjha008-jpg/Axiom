import { NextResponse, type NextRequest } from "next/server";
import { forgetResearch, grantResearch, guestResearchIds, guestResearchLimit, researchId } from "@/lib/guest-research";

const resultParts = new Set(["events", "report", "sources", "claims", "graph"]);
const noStore = { "Cache-Control": "no-store" };

function allows(method: string, [root, id, part, extra]: string[]) {
  if (extra) return false;
  if (root === "health") return !id && method === "GET";
  if (root !== "research") return false;
  if (!id) return method === "GET" || method === "POST";
  if (!researchId.test(id)) return false;
  if (!part) return method === "GET" || method === "PATCH" || method === "DELETE";
  return method === "GET" ? resultParts.has(part) : method === "POST" && (part === "cancel" || part === "retry");
}

function error(detail: string, status: number) {
  return NextResponse.json({ detail }, { status, headers: noStore });
}

function relay(response: Response, isStream = false) {
  const headers = new Headers(noStore);
  const contentType = response.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  if (isStream) headers.set("X-Accel-Buffering", "no");
  return new NextResponse(response.body, { status: response.status, headers });
}

function upstream(request: NextRequest, apiKey?: string) {
  const headers = new Headers();
  if (apiKey) headers.set("X-API-Key", apiKey);
  const lastEvent = request.headers.get("last-event-id");
  if (lastEvent) headers.set("Last-Event-ID", lastEvent);
  if (request.method === "POST" || request.method === "PATCH") headers.set("Content-Type", "application/json");

  return (path: string, search = "", body?: string, isStream = false) => {
    const target = new URL(path, process.env.AXIOM_BACKEND_URL || "http://127.0.0.1:8000");
    target.search = search;
    return fetch(target, {
      method: request.method,
      headers,
      body,
      signal: isStream ? request.signal : AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
      redirect: "error",
      cache: "no-store",
    });
  };
}

type BackendRequest = ReturnType<typeof upstream>;

async function guestHistory(send: BackendRequest, ids: Set<string>, query: URLSearchParams) {
  const entries = await Promise.all([...ids].map(async (id) => {
    const response = await send(`/research/${id}`);
    if (response.status === 404) return { id };
    if (!response.ok) throw new Error("Research history request failed");
    const session: { created_at: string } = await response.json();
    return { id, session };
  }));
  const sessions = entries.flatMap(({ session }) => session ? [session] : []);
  sessions.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const offset = Math.max(0, Number.parseInt(query.get("offset") ?? "", 10) || 0);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.get("limit") ?? "", 10) || 20));
  const response = NextResponse.json(sessions.slice(offset, offset + limit), { headers: noStore });
  for (const { id, session } of entries) {
    if (!session) forgetResearch(response, id);
  }
  return response;
}

async function forwardGuest(request: NextRequest, path: string[], key: string) {
  const [, id, part] = path;
  const method = request.method;
  const ids = guestResearchIds(request, key);
  const send = upstream(request, key);

  if (!id && method === "GET") return guestHistory(send, ids, request.nextUrl.searchParams);
  if (!id) {
    if (ids.size >= guestResearchLimit) return error("Your library is full. Delete a finished session to start another.", 409);
    const payload: { parent_id?: unknown } | null = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return error("Enter a research question.", 400);
    if (payload.parent_id != null && (typeof payload.parent_id !== "string" || !ids.has(payload.parent_id))) {
      return error("Parent research not found.", 404);
    }
    const upstreamResponse = await send("/research", "", JSON.stringify(payload));
    if (!upstreamResponse.ok) return relay(upstreamResponse);
    const session: { id?: string } = await upstreamResponse.json();
    if (!session.id || !researchId.test(session.id)) return error("Research could not be opened.", 502);
    const response = NextResponse.json(session, { status: upstreamResponse.status, headers: noStore });
    grantResearch(response, session.id, key);
    return response;
  }

  if (!ids.has(id)) return error("Research not found.", 404);
  const isStream = part === "events";
  const body = method === "POST" || method === "PATCH" ? await request.text() : undefined;
  const result = await send(`/${path.join("/")}`, request.nextUrl.search, body, isStream);
  const response = relay(result, isStream);
  if (method === "DELETE" && (result.ok || result.status === 404)) forgetResearch(response, id);
  return response;
}

async function forward(request: NextRequest, context: RouteContext<"/api/axiom/[...path]">) {
  const { path } = await context.params;
  const method = request.method;
  if (!allows(method, path)) return error("Endpoint unavailable.", 404);

  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if ((site && site !== "same-origin" && site !== "none") || (origin && (!URL.canParse(origin) || new URL(origin).host !== host))) {
    return error("Origin not allowed.", 403);
  }

  const apiKey = process.env.AXIOM_BACKEND_API_KEY;
  try {
    if (path[0] === "research" && (apiKey || process.env.VERCEL)) {
      if (!apiKey) return error("Research is temporarily unavailable.", 503);
      return await forwardGuest(request, path, apiKey);
    }
    const isStream = path[2] === "events";
    const body = method === "POST" || method === "PATCH" ? await request.text() : undefined;
    return relay(await upstream(request, apiKey)(`/${path.join("/")}`, request.nextUrl.search, body, isStream), isStream);
  } catch {
    return error("Axiom could not reach the research backend. Check that it is running and try again.", 503);
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
