import { db } from './index';
import { projects } from './schema';
import { summarize } from '../lib/projects';
import { catalogProjects } from '../lib/catalog';

const rows = catalogProjects.map((published, position) => (
  {slug:published.slug,position,revision:1,updatedAt:Date.now(),pending:false,draft:published,published,summary:summarize(published)}
));
for (let i=0;i<rows.length;i+=8) {
  await db.insert(projects).values(rows.slice(i,i+8)).onConflictDoNothing({target: projects.slug});
}
console.log(`${rows.length} progetti sorgente; ${(await db.select({slug:projects.slug}).from(projects)).length} in archivio.`);
