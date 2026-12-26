import app from "../packages/web/src/api/index";

// vercel.json rewrites /api/:path* to this function; when the platform hands us
// the rewritten URL (/api?path=...), restore the original path so Hono routes match.
const handler = (request: Request) => {
  const url = new URL(request.url);
  const rewrittenPath = url.searchParams.get("path");

  if ((url.pathname === "/api" || url.pathname === "/api/index") && rewrittenPath !== null) {
    url.searchParams.delete("path");
    url.pathname = `/api/${rewrittenPath}`;
    return app.fetch(new Request(url, request));
  }

  return app.fetch(request);
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
export const HEAD = handler;
