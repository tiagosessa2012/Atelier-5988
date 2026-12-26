// TEMPLATE-MANAGED (__ prefix) — do not edit. Define tables in ./schema.ts
// and query via: import { db } from "./database";
import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

/** False when no DATABASE_URL is set; public pages then serve the bundled catalog. */
export const hasDatabase = !!process.env.DATABASE_URL?.trim();

// Without a configured database, an empty in-memory client keeps the API module loadable;
// database-backed procedures (CMS, auth) then fail instead of crashing every endpoint.
const client = createClient({
  url: hasDatabase ? process.env.DATABASE_URL!.trim() : ":memory:",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
