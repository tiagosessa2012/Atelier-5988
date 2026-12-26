import { ORPCError } from '@orpc/server';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { z } from 'zod';
import { categories, type Project } from '../../shared/projects';
import { base } from '../__core/app';
import { auth } from '../auth';
import { admin } from '../middleware/admin';
import { db, hasDatabase } from '../database';
import { projects } from '../database/schema';
import { catalogProjects } from '../lib/catalog';
import { imagePaths, plainHtml, projectFacts, summarize } from '../lib/projects';
import { confirmAsset, getPreview, imageMimes, localMedia, maxImageSize, mediaKey, signUpload } from '../lib/project-media';

const slug = z.string().max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const projectKey = z.object({slug});
const path = z.string().max(260);
const field = (max:number) => z.string().trim().max(max);
const picture = z.object({src:path,alt:field(400),caption:field(1200)});
const tag = z.object({href:z.string().max(240).regex(/^\/(anno|paesaggio|luogo)\/[a-z0-9-]+\/$/), label:field(160).min(1)});
const change = z.object({
  slug, revision:z.int().min(0), title:field(160).min(1), cover:path, coverAlt:field(400), badge:field(80),
  cats:z.array(z.enum(categories.map(([key])=>key))).max(3), intro:field(12000), gallery:z.array(picture).max(65), tags:z.array(tag).max(50),
  feature:z.int().min(1).max(999).nullable(), hero:path, description:field(45000).optional(), credits:field(30000).optional(), publish:z.boolean(),
});
function safePaths(project:Project, previous?:Project) {
  const inherited = new Set(previous ? imagePaths(previous) : []);
  return imagePaths(project).every(src=>inherited.has(src)||mediaKey(src,project.slug)||localMedia.test(src));
}
const bySlug = async (s:string) => (await db.select().from(projects).where(eq(projects.slug,s)).limit(1))[0];

export const publicProjects = {
  list: base.handler(async () => {
    if(!hasDatabase) return catalogProjects.map(summarize);
    return (await db.select({summary:projects.summary}).from(projects).where(isNotNull(projects.summary)).orderBy(asc(projects.position),asc(projects.slug))).flatMap(x=>x.summary?[x.summary]:[]);
  }),
  detail: base.input(projectKey).handler(async ({input})=>{
    if(!hasDatabase) return catalogProjects.find(p=>p.slug===input.slug) ?? null;
    return (await db.select({published:projects.published}).from(projects).where(and(eq(projects.slug,input.slug),isNotNull(projects.published))).limit(1))[0]?.published ?? null;
  }),
};
export const cms = {
  session: admin.handler(({context})=>({name:context.user.name, email:context.user.email})),
  list: admin.handler(async () => (await db.select({slug:projects.slug,draft:projects.draft,pending:projects.pending,live:projects.summary,updated:projects.updatedAt}).from(projects).orderBy(asc(projects.position),asc(projects.slug))).map(({slug,draft,pending,live,updated})=>({slug, title:draft.title, cover:draft.cover.startsWith('/atelier/')?draft.cover:live?.cover||'', categories:draft.cats, badge:draft.badge, featured:draft.feature, published:!!live,pending,updated}))),
  detail: admin.input(projectKey).handler(async ({input})=>{
    const row = await bySlug(input.slug);
    if(!row)throw new ORPCError('NOT_FOUND');
    const previews = await Promise.all(imagePaths(row.draft).map(src=>getPreview(src,input.slug)));
    return {project:row.draft,published:!!row.published,pending:row.pending,revision:row.revision,previews:Object.fromEntries(previews.filter(entry=>entry!==null))};
  }),
  save: admin.input(change).handler(async ({input})=>{
    const old = await bySlug(input.slug);
    if ((old?.revision ?? 0)!==input.revision) throw new ORPCError('CONFLICT',{message:input.revision?'Il progetto è stato modificato. Chiudi e riapri la scheda.':'Questo indirizzo è già usato. Scegli uno slug diverso.'});
    if (input.publish && (!input.cover || !input.cats.length)) throw new ORPCError('BAD_REQUEST',{message:'Per pubblicare, aggiungi una copertina e almeno una categoria.'});
    const gallery = input.gallery.map((g)=>{
      const before = old?.draft.gallery.find(p=>p.src===g.src);
      return {...g, original: before?.original ?? '', ...(before?.unavailable?{unavailable:true}:{})};
    });
    const tags=[...new Map(input.tags.map(t=>[t.href,t])).values()];
    const draft:Project = {slug:input.slug,title:input.title,cover:input.cover,coverAlt:input.coverAlt,badge:input.badge,cats:[...new Set(input.cats)],intro:input.intro,gallery,tags, feature:input.feature,hero:input.hero,
      body:input.description===undefined?old?.draft.body??'':plainHtml(input.description),facts:projectFacts(old?.draft,tags,input.credits),map:old?.draft.map??null};
    if(draft.hero && ![draft.cover,...draft.gallery.filter(g=>!g.unavailable).map(g=>g.src)].includes(draft.hero)) draft.hero='';
    if(!safePaths(draft,old?.draft)) throw new ORPCError('BAD_REQUEST',{message:'Una delle immagini non appartiene al progetto.'});
    const previouslySaved = new Set(old ? imagePaths(old.draft) : []);
    const uploaded = imagePaths(draft).filter(src=>mediaKey(src,draft.slug)&&!previouslySaved.has(src));
    const verified = await Promise.all(uploaded.map(src=>confirmAsset(src,draft.slug)));
    if(verified.includes(false)) throw new ORPCError('BAD_REQUEST',{message:'Una foto non è stata caricata correttamente. Riprova.'});
    const fields = {revision:input.revision+1, updatedAt:Date.now(), draft, pending:!input.publish, ...(input.publish?{published:draft,summary:summarize(draft)}:{})};
    const saved = old
      ? await db.update(projects).set(fields).where(and(eq(projects.slug,input.slug),eq(projects.revision,input.revision))).returning({revision:projects.revision})
      : await db.insert(projects).values({...fields,slug:input.slug,position:1000000}).onConflictDoNothing().returning({revision:projects.revision});
    if (!saved.length) throw new ORPCError('CONFLICT',{message:'Un’altra modifica è stata salvata prima della tua. Riapri il progetto e riprova.'});
    return {revision:fields.revision,published:input.publish||!!old?.published,pending:fields.pending};
  }),
  upload: admin.input(z.object({slug,type:z.enum(imageMimes),size:z.int().min(1).max(maxImageSize)})).handler(({input})=>signUpload(input.slug,input.type,input.size)),
  setPassword: admin.input(z.object({password:z.string().min(12).max(128)})).handler(async ({input,context})=>{
    try { await auth.api.setPassword({headers:context.headers,body:{newPassword:input.password}}); }
    catch { throw new ORPCError('BAD_REQUEST',{message:'Non è stato possibile impostare la password. Se l’hai già impostata, usa quella oppure accedi con Google.'}); }
    return {ok:true};
  }),
};
