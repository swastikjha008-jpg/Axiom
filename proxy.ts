import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const password = process.env.SITE_PASSWORD;
  if (!password) {
    return process.env.VERCEL ? new NextResponse("SITE_PASSWORD is not set", { status: 503 }) : NextResponse.next();
  }
  if (request.headers.get("authorization") === `Basic ${btoa(`axiom:${password}`)}`) return NextResponse.next();
  return new NextResponse("Login required", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Axiom"' } });
}
