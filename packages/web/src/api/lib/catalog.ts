import catalog from '../../web/data/catalog.json';
import type { Project } from '../../shared/projects';

const ids = [...new Set([...catalog.home,...Object.values(catalog.categories).flat(),...Object.keys(catalog.projects)])];
const all = catalog.projects as unknown as Record<string,Omit<Project,'feature'|'hero'>>;

/** The bundled project archive, in display order, shaped exactly as the seed stores it. */
export const catalogProjects:Project[] = ids.map((slug) => {
  const source = all[slug]!;
  const featured = catalog.home.indexOf(slug);
  const originalHero = featured===0 ? source.gallery.filter(g=>g.caption.trim().toLowerCase()==='terrazzo'&&!g.unavailable)[1] : undefined;
  return {...source, feature:featured===-1?null:featured+1, hero:featured===-1?'':originalHero?.src ?? source.gallery.find(g=>!g.unavailable)?.src ?? source.cover};
});
