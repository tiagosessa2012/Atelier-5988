import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { auth } from "./auth";
import { cms, publicProjects } from "./routes/projects";
import { servePublishedImage } from "./lib/project-media";

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router — typed end-to-end via the clients
// (web: src/web/lib/api.ts, mobile: lib/api.ts).
// Keep each routes/ file under 500 lines (`bun run lint` enforces this);
// split into more feature files as they grow.
// Patterns and examples: skills/app/references/api.md
export const router = {
  ping,
  projects: publicProjects,
  cms,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
// Rare plain-HTTP endpoints (webhooks, streaming, the Better Auth handler)
// register here with full paths, e.g. app.post("/api/webhooks/example", ...)

app.on(["GET", "POST"], "/api/auth/*", (c) => {
  if (c.req.method === "POST" && c.req.header("sec-fetch-site") === "cross-site") return c.json({message:"Invalid origin"},403);
  return auth.handler(c.req.raw);
});
app.get("/api/project-media/:slug/:id", (c) => servePublishedImage(c.req.param("slug"),c.req.param("id")));

export default app;
