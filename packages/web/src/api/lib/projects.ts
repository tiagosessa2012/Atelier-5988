import { isYear, type Project, type Summary, type Tag } from '../../shared/projects';

export function summarize(p:Project):Summary {
  const { slug, title, cover, coverAlt, badge, cats, tags, feature, hero } = p;
  return { slug, title, cover, coverAlt, badge, cats, tags, feature, hero };
}
const esc = (text:string) => text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]!));
const metadata = /<div class="taxonomy-(anno|luogo) [^"]*">[\s\S]*?<\/div>/gi;
export function projectFacts(previous:Project|undefined, tags:Tag[], credits:string|undefined) {
  const old = previous?.facts ?? '';
  const block = [...old.matchAll(metadata)];
  const latest=(t:Tag[])=>JSON.stringify(t.filter(x=>isYear(x)||x.href.startsWith('/luogo/')).sort((a,b)=>a.href.localeCompare(b.href)));
  const changed=latest(previous?.tags??[])!==latest(tags);
  if(!changed&&credits===undefined)return old;
  const compose = (group:'anno'|'luogo', name:string)=>{
    const list=tags.filter(t=>t.href.startsWith(`/${group}/`));
    if(!list.length)return '';
    return `<div class="taxonomy-${group} adv-dato wp-block-post-terms"><span class="wp-block-post-terms__prefix">${name}: </span>${list.map(t=>`<a href="${t.href}">${esc(t.label)}</a>`).join(', ')}</div>`;
  };
  return (changed?compose('luogo','Luogo')+compose('anno','Anno'):block.map(b=>b[0]).join(''))+(credits===undefined?old.replace(metadata,''):plainHtml(credits));
}
export function plainHtml(value:string) {
  return value.trim().split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${esc(p).replace(/\r?\n/g,'<br>')}</p>`).join('');
}
export const imagePaths = (p:Project) => [...new Set([p.cover, p.hero, ...p.gallery.filter(g=>!g.unavailable).map(g=>g.src)].filter(Boolean))];
