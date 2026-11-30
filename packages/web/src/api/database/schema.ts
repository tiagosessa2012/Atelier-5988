import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Project, Summary } from '../../shared/projects';

export const projects = sqliteTable('atelier_project', {
  slug: text().primaryKey(),
  position: integer().notNull(),
  revision: integer().notNull(),
  updatedAt: integer('updated_at').notNull(),
  pending: integer({mode:'boolean'}).notNull(),
  draft: text({mode:'json'}).$type<Project>().notNull(),
  published: text({mode:'json'}).$type<Project>(),
  summary: text({mode:'json'}).$type<Summary>(),
});

export * from "./auth-schema";
