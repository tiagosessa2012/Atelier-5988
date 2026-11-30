import catalog from '../../web/data/catalog.json';
import { db } from './index';
import { projects } from './schema';
import { summarize } from '../lib/projects';
import type { Project } from '../../shared/projects';

const ids = [...new Set([...catalog.home,...Object.values(catalog.categories).flat(),...Object.keys(catalog.projects)])];
const all = catalog.projects as unknown as Record<string,Omit<Project,'feature'|'hero'>>;
const rows = ids.map((slug, position) => {
  const source = all[slug]!;
  const featured = catalog.home.indexOf(slug);
  const originalHero = featured===0 ? source.gallery.filter(g=>g.caption.trim().toLowerCase()==='terrazzo'&&!g.unavailable)[1] : undefined;
  const published:Project = {...source, feature:featured===-1?null:featured+1, hero:featured===-1?'':originalHero?.src ?? source.gallery.find(g=>!g.unavailable)?.src ?? source.cover};
  return {slug,position,revision:1,updatedAt:Date.now(),pending:false,draft:published,published,summary:summarize(published)};
});
for (let i=0;i<rows.length;i+=8) {
  await db.insert(projects).values(rows.slice(i,i+8)).onConflictDoNothing({target: projects.slug});
}
console.log(`${rows.length} progetti sorgente; ${(await db.select({slug:projects.slug}).from(projects)).length} in archivio.`);
