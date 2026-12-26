import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, ChevronDown, ChevronUp, CircleAlert, ImagePlus, LockKeyhole, LogOut, Plus, Search, X } from 'lucide-react';
import { blankProject, categories, isYear, slugify, type Project, type Tag } from '../../shared/projects';
import { authClient } from '../lib/auth';
import { orpc } from '../lib/api';
import { cmsSession, cmsList, cmsProject, saveProject, signProjectUpload, setCmsPassword } from '../queries/projects';
import editorial from '../data/editorial.json';
import './admin.css';

const message=(error:unknown)=>error instanceof Error && !['Internal server error','Input validation failed'].includes(error.message) ? error.message : 'Operazione non riuscita. Controlla i campi o riprova.';
const options=['Work in progress','New photos'];
const limit=15*1024*1024;
const allowed=['image/jpeg','image/png','image/webp','image/avif'] as const;
const categoryName=(id:string)=>categories.find(c=>c[0]===id)?.[1]??id;
const toPlain=(html:string)=>{
  const d=new DOMParser().parseFromString(html.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|h[1-6]|div)>/gi,'\n\n'),'text/html');
  return (d.body.textContent??'').trim().replace(/\n{3,}/g,'\n\n');
};
const badgeName=(badge:string)=>options.find(b=>b.toLowerCase()===badge.toLowerCase())??badge;
function Section({number,title,children}:{number:string;title:string;children:ReactNode}){
  return <section className="cms-section"><h2><span>{number}</span>{title}</h2>{children}</section>;
}
function Pill({published,pending}:{published:boolean;pending:boolean}){
  return <span className={`cms-pill ${published?'live':'draft'}`}>{published?pending?'Modifiche in bozza':'Pubblicato':'Bozza'}</span>;
}
function Login(){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(()=>new URLSearchParams(window.location.search).has('error')||new URLSearchParams(window.location.search).get('login')==='error'?'Accesso Google non riuscito: usa l’account autorizzato oppure email e password.':'');
  const [show,setShow]=useState(false);
  useEffect(()=>{if(window.location.search)history.replaceState(null,'','/admin')},[]);
  async function google(){
    setBusy(true);setError('');
    try {
      const res=await authClient.signIn.social({provider:'google',callbackURL:'/admin',errorCallbackURL:'/admin?login=error'});
      if(res.error){setError(res.error.code==='PROVIDER_NOT_FOUND'?'Accesso con Google non ancora configurato. Usa email e password.':'Non è stato possibile accedere con Google. Riprova.');setBusy(false);}
    } catch {setError('Accesso non riuscito. Riprova.');setBusy(false);}
  }
  async function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError('');
    const values=new FormData(e.currentTarget);
    try {
      const r=await authClient.signIn.email({email:String(values.get('email')),password:String(values.get('password')),rememberMe:false});
      if(r.error)setError(r.error.code==='INVALID_EMAIL_OR_PASSWORD'?'Email o password non valida.':r.error.status===429?'Troppi tentativi. Riprova tra un minuto.':'Accesso non riuscito. Riprova.');
    } catch {setError('Accesso non riuscito. Riprova.');}
    finally {setBusy(false);}
  }
  return <main className="cms-login"><section className="cms-login-card"><img src={editorial.logo} alt="Atelier delle Verdure"/><div className="cms-kicker"><LockKeyhole size={15}/> Area riservata</div><h1>Gestione progetti<span>.</span></h1><p>Accedi con l’account autorizzato per aggiornare il portfolio.</p><button type="button" disabled={busy} className="cms-button primary" onClick={google}>{busy?'Accesso in corso…':'Continua con Google'} <ArrowUpRight size={17}/></button>
    <button className="cms-plain" type="button" disabled={busy} onClick={()=>setShow(!show)} aria-expanded={show}>{show?'Nascondi accesso con password':'Accedi con email e password'}</button>
    {show&&<form className="cms-form" onSubmit={login}><label>Email<input name="email" type="email" required autoComplete="username"/></label><label>Password<input name="password" type="password" required autoComplete="current-password"/></label><button className="cms-button" disabled={busy}>Accedi</button></form>}
    {error&&<p role="alert" className="cms-error">{error}</p>}
  </section></main>;
}
function PasswordSettings(){
  const mutation=useMutation(setCmsPassword);
  const [feedback,setFeedback]=useState('');
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setFeedback('');const form=e.currentTarget;const values=new FormData(form);const password=String(values.get('password'));
    if(password!==values.get('confirm')){setFeedback('Le due password non coincidono.');return;}
    try {await mutation.mutateAsync({password});form.reset();setFeedback('Password impostata. Ora puoi accedere anche con email e password.');}
    catch(e){setFeedback(message(e));}
  }
  return <details className="cms-settings"><summary>Imposta una password per l’accesso via email</summary><p>Facoltativo. Usa almeno 12 caratteri.</p><form className="cms-form" onSubmit={submit}><label>Nuova password<input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label><label>Conferma password<input type="password" name="confirm" autoComplete="new-password" minLength={12} maxLength={128} required/></label><button className="cms-button" disabled={mutation.isPending}>{mutation.isPending?'Salvataggio…':'Imposta password'}</button><p role="status">{feedback}</p></form></details>;
}
function ProjectList({open}:{open:(slug:string)=>void}){
  const q=useQuery(cmsList);
  const [search,setSearch]=useState('');const [filter,setFilter]=useState('all');
  const rows=q.data??[];
  const statuses=[['all','Tutti',rows.length],['draft','Con bozze',rows.filter(p=>p.pending||!p.published).length],['live','Pubblicati',rows.filter(p=>p.published).length],['featured','Nel carosello',rows.filter(p=>p.featured!==null).length]] as const;
  const results=rows.filter(p=>`${p.title} ${p.badge} ${p.categories.map(categoryName).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase())&&(filter==='all'||filter==='live'&&p.published||filter==='draft'&&(p.pending||!p.published)||filter==='featured'&&p.featured!==null));
  if(filter==='featured')results.sort((a,b)=>(a.featured??0)-(b.featured??0));
  return <main className="cms-wrap"><div className="cms-heading"><div><span className="cms-kicker">01 / Portfolio</span><h1>Progetti<span>.</span></h1><p>Crea, modifica e pubblica le schede del sito.</p></div><button className="cms-button primary" onClick={()=>open('new')}><Plus size={18}/> Nuovo progetto</button></div>
    <div className="cms-tools"><div className="cms-tabs" role="group" aria-label="Filtra progetti">{statuses.map(([id,label,count])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label} <span>{q.isSuccess?count:'–'}</span></button>)}</div><label className="cms-search"><Search size={18}/><input aria-label="Cerca progetti" placeholder="Cerca un progetto…" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
    {q.isPending?<p role="status" className="cms-empty">Caricamento progetti…</p>:q.isError?<p role="alert" className="cms-empty">Impossibile caricare i progetti. <button className="cms-plain" onClick={()=>void q.refetch()}>Riprova</button></p>:results.length?<div className="cms-list"><div className="cms-row cms-list-label" aria-hidden="true"><span>Progetto</span><span>Categoria</span><span>Stato</span><span>Carosello</span><span/></div>{results.map(p=><button className="cms-row" key={p.slug} onClick={()=>open(p.slug)}><span className="cms-row-name">{p.cover?<img src={p.cover} alt="" loading="lazy"/>:<i/>}<span>{p.title}{p.badge&&<small>{p.badge}</small>}</span></span><span className="cms-row-cat">{p.categories.map(categoryName).join(' / ')||'—'}</span><Pill published={p.published} pending={p.pending}/><span className="cms-row-feature">{p.featured!==null?`#${p.featured}`:'—'}</span><ArrowUpRight size={16} className="cms-row-arrow"/></button>)}</div>:<p className="cms-empty">Nessun progetto corrisponde alla ricerca.</p>}
    <PasswordSettings/>
  </main>;
}
type Loaded={project:Project;revision:number;published:boolean;pending:boolean;previews:Record<string,string>};
const empty:Loaded={project:blankProject(),revision:0,published:false,pending:true,previews:{}};
function EditorLoader({slug,back}:{slug:string;back:()=>void}){
  const q=useQuery(cmsProject(slug==='new'?'':slug));
  if(slug==='new')return <Editor initial={empty} back={back}/>;
  if(q.isPending)return <main className="cms-wrap cms-empty" role="status">Caricamento scheda…</main>;
  if(!q.data)return <main className="cms-wrap cms-empty"><p role="alert">Impossibile aprire la scheda.</p><button className="cms-button" onClick={back}>Torna ai progetti</button></main>;
  return <Editor initial={q.data} back={back}/>;
}
function Editor({initial,back}:{initial:Loaded;back:()=>void}){
  const [p,setP]=useState(initial.project);
  const [meta,setMeta]=useState(initial);
  const [previews,setPreviews]=useState(initial.previews);
  const [description,setDescription]=useState(toPlain(initial.project.body));const [credits,setCredits]=useState(toPlain(initial.project.facts.replace(/<div class="taxonomy-(anno|luogo) [^"]*">[\s\S]*?<\/div>/gi,'')));
  const [years,setYears]=useState(initial.project.tags.filter(isYear).map(t=>t.label).join(', '));
  const [savedText,setSavedText]=useState({description,credits});
  const [newTag,setNewTag]=useState('');const [badge,setBadge]=useState(badgeName(initial.project.badge));
  const [changed,setChanged]=useState(false);const [slugLocked,setSlugLocked]=useState(initial.revision>0);
  const [uploading,setUploading]=useState('');const [feedback,setFeedback]=useState<{error:boolean;text:string}|null>(null);
  const cache=useQueryClient();const save=useMutation(saveProject);const upload=useMutation(signProjectUpload);
  const busy=!!uploading||save.isPending; const src=(path:string)=>previews[path]||path;
  useEffect(()=>{
    if(!changed)return;
    const before=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',before);return()=>window.removeEventListener('beforeunload',before);
  },[changed]);
  const apply=(patch:Partial<Project>)=>{setP(old=>({...old,...patch}));setChanged(true);};
  function changeTitle(title:string){apply({title,...(!slugLocked?{slug:slugify(title).slice(0,140).replace(/-$/,'')}:{})});}
  function flipCat(cat:string){apply({cats:p.cats.includes(cat)?p.cats.filter(c=>c!==cat):[...p.cats,cat]});}
  function addTag(){const label=newTag.trim();const tagSlug=slugify(label);if(!label||!tagSlug)return;const href=`/paesaggio/${tagSlug}/`;if(!p.tags.some(t=>t.href===href))apply({tags:[...p.tags,{label,href}]});setNewTag('');}
  function backSafe(){if(!changed||window.confirm('Uscire senza salvare le modifiche?'))back();}
  async function uploadFiles(files:FileList|null,kind:'cover'|'gallery'){
    if(!files?.length)return;
    if(!p.slug){setFeedback({error:true,text:'Inserisci prima il titolo e l’indirizzo della scheda.'});return;}
    setSlugLocked(true);setUploading('Caricamento immagini…');setFeedback(null);
    try {
      for (const [ix,file] of Array.from(files).entries()) {
        const type=allowed.find(t=>t===file.type);
        if(!type||!file.size||file.size>limit)throw new Error(`${file.name}: scegli un’immagine JPEG, PNG, WebP o AVIF fino a 15 MB.`);
        if(kind==='gallery'&&p.gallery.length+ix>=65)throw new Error('La galleria può contenere al massimo 65 immagini.');
        setUploading(`Caricamento ${ix+1}/${files.length}…`);
        const signed=await upload.mutateAsync({slug:p.slug,type,size:file.size});
        const sent=await fetch(signed.url,{method:'PUT',body:file,headers:{'Content-Type':type}});
        if(!sent.ok)throw new Error('Caricamento non riuscito. Riprova.');
        setPreviews(old=>({...old,[signed.path]:signed.preview}));
        if(kind==='cover')apply({cover:signed.path,coverAlt:p.title});
        else {setP(old=>({...old,gallery:[...old.gallery,{src:signed.path,alt:old.title,caption:'',original:''}]}));setChanged(true);}
      }
    } catch(e){setFeedback({error:true,text:message(e)});}
    finally{setUploading('');}
  }
  function reorder(i:number,d:number){const gallery=[...p.gallery];[gallery[i],gallery[i+d]]=[gallery[i+d]!,gallery[i]!];apply({gallery});}
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const publish=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish';
    setFeedback(null);
    const oldYears=initial.project.tags.filter(isYear); const yearEdits=years!==oldYears.map(t=>t.label).join(', ');
    const yearLabels=years.split(',').map(s=>s.trim()).filter(Boolean);
    if(yearEdits&&yearLabels.some(y=>!/^(?:19|20|21)\d{2}(?:-(?:19|20|21)\d{2})?$/.test(y))){setFeedback({error:true,text:'Indica gli anni separati da virgole (es. 2024, 2025) o un intervallo (es. 2024-2025).'});return;}
    const yearTags:Tag[]=yearEdits?yearLabels.map(label=>({label,href:`/anno/${label}/`})):oldYears;
    try {
      const saved=await save.mutateAsync({slug:p.slug,revision:meta.revision,title:p.title,cats:categories.map(c=>c[0]).filter(c=>p.cats.includes(c)),intro:p.intro,cover:p.cover,coverAlt:p.coverAlt,badge:badge===badgeName(initial.project.badge)?initial.project.badge:badge,tags:[...p.tags.filter(t=>!isYear(t)),...yearTags],hero:p.hero,feature:p.feature,gallery:p.gallery,description:description===savedText.description?undefined:description,credits:credits===savedText.credits?undefined:credits,publish});
      setMeta(m=>({...m,...saved}));setSavedText({description,credits});setSlugLocked(true);setChanged(false);
      setFeedback({error:false,text:publish?'Progetto pubblicato. Il sito è aggiornato.':saved.published?'Bozza salvata. La versione online non è cambiata.':'Bozza salvata. Il progetto non è ancora visibile sul sito.'});
      void cache.invalidateQueries({queryKey:cmsList.queryKey});
      void cache.invalidateQueries({queryKey:orpc.projects.key()});
    }catch(e){setFeedback({error:true,text:message(e)});}
  }
  return <main className="cms-wrap"><button className="cms-plain cms-back" onClick={backSafe} disabled={busy}><ArrowLeft size={16}/> Tutti i progetti</button><div className="cms-heading editor"><div><span className="cms-kicker">02 / Scheda progetto</span><h1>{p.title||'Nuovo progetto'}<span>.</span></h1></div><Pill published={meta.published} pending={meta.pending}/></div>
    <form className="cms-editor" onSubmit={submit}>
      <div className="cms-editor-main"><fieldset disabled={busy}>
        <Section number="01" title="Informazioni"><label>Titolo<input required maxLength={160} value={p.title} onChange={e=>changeTitle(e.target.value)}/></label><label>Indirizzo della scheda<div className="cms-slug"><span>/progetti/</span><input required maxLength={140} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={p.slug} readOnly={slugLocked} onChange={e=>apply({slug:e.target.value.toLowerCase()})}/><span>/</span></div></label>
        <label>Introduzione<textarea rows={3} maxLength={12000} value={p.intro} onChange={e=>apply({intro:e.target.value})}/></label><label>Descrizione<textarea rows={8} maxLength={45000} value={description} onChange={e=>{setDescription(e.target.value);setChanged(true);}}/></label><label>Crediti e dati di progetto<textarea rows={5} maxLength={30000} value={credits} onChange={e=>{setCredits(e.target.value);setChanged(true);}}/></label>{initial.project.body&&<small>Modificando descrizione o crediti, il campo viene salvato come testo semplice.</small>}</Section>
        <Section number="02" title="Immagini"><div className="cms-cover">{p.cover?<img src={src(p.cover)} alt={p.coverAlt||p.title}/>:<span><ImagePlus size={27}/> Nessuna copertina</span>}</div><div className="cms-media-bar"><label className="cms-button cms-upload"><ImagePlus size={17}/> {p.cover?'Sostituisci copertina':'Carica copertina'}<input type="file" aria-label="Carica copertina" accept={allowed.join(',')} onChange={e=>{void uploadFiles(e.target.files,'cover');}} onClick={e=>{e.currentTarget.value='';}}/></label><small>JPG, PNG, WebP, AVIF · max 15 MB per foto</small></div>{p.cover&&<label>Testo alternativo copertina<input maxLength={400} value={p.coverAlt} onChange={e=>apply({coverAlt:e.target.value})}/></label>}
          <div className="cms-media-bar"><h3>Galleria <span>{p.gallery.length}</span></h3><label className="cms-button cms-upload"><Plus size={17}/> Aggiungi foto<input type="file" multiple aria-label="Aggiungi foto" accept={allowed.join(',')} onChange={e=>{void uploadFiles(e.target.files,'gallery');}} onClick={e=>{e.currentTarget.value='';}}/></label></div>
          <div className="cms-photos">{p.gallery.map((photo,i)=><div key={`${photo.src}-${i}`} className="cms-photo">{photo.unavailable?<div className="cms-photo-broken">Non disponibile</div>:<img src={src(photo.src)} alt="" loading="lazy"/>}<div><label>Didascalia <input maxLength={1200} value={photo.caption} onChange={e=>apply({gallery:p.gallery.map((g,j)=>j===i?{...g,caption:e.target.value}:g)})}/></label><label>Testo alternativo <input maxLength={400} value={photo.alt} onChange={e=>apply({gallery:p.gallery.map((g,j)=>j===i?{...g,alt:e.target.value}:g)})}/></label></div><div className="cms-photo-buttons"><button type="button" aria-label={`Sposta in alto la foto ${i+1}`} disabled={i===0} onClick={()=>reorder(i,-1)}><ChevronUp size={17}/></button><button type="button" aria-label={`Sposta in basso la foto ${i+1}`} disabled={i===p.gallery.length-1} onClick={()=>reorder(i,1)}><ChevronDown size={17}/></button><button type="button" aria-label={`Rimuovi foto ${i+1}`} onClick={()=>apply({gallery:p.gallery.filter((_,j)=>j!==i),...(p.hero===photo.src?{hero:''}:{})})}><X size={16}/></button></div></div>)}</div>
        </Section>
      </fieldset></div>
      <div className="cms-editor-side"><fieldset disabled={busy}>
        <Section number="03" title="Archivio"><div className="cms-checks" role="group" aria-label="Categorie"><strong>Categorie</strong>{categories.map(([id,label])=><label key={id}><input type="checkbox" checked={p.cats.includes(id)} onChange={()=>flipCat(id)}/>{label}</label>)}</div><label>Anno o anni<input placeholder="2025, 2026" value={years} onChange={e=>{setYears(e.target.value);setChanged(true);}}/></label><label>Etichetta sulla scheda<select value={badge} onChange={e=>{setBadge(e.target.value);setChanged(true);}}><option value="">Nessuna</option>{[...new Set([...options,badge].filter(Boolean))].map(b=><option key={b}>{b}</option>)}</select></label><div className="cms-tags"><label>Aggiungi tag<div className="cms-inline"><input placeholder="Es. giardini" value={newTag} maxLength={140} onChange={e=>setNewTag(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addTag();}}}/><button type="button" className="cms-button" onClick={addTag} aria-label="Aggiungi tag"><Plus size={17}/></button></div></label><div>{p.tags.filter(t=>!isYear(t)).map(t=><button type="button" className="cms-tag" key={t.href} aria-label={`Rimuovi tag: ${t.label}`} onClick={()=>apply({tags:p.tags.filter(x=>x.href!==t.href)})}>{t.label}<X size={12}/></button>)}</div></div></Section>
        <Section number="04" title="Carosello"><label className="cms-check-line"><input type="checkbox" checked={p.feature!==null} onChange={e=>apply({feature:e.target.checked?99:null})}/> Mostra in home</label>{p.feature!==null&&<><label>Posizione<input type="number" min={1} max={999} required value={p.feature??''} onChange={e=>apply({feature:e.target.valueAsNumber||1})}/><small>Il numero più basso appare per primo.</small></label><label>Immagine<select value={p.hero} onChange={e=>apply({hero:e.target.value})}><option value="">Usa copertina</option>{p.gallery.filter(g=>!g.unavailable).map((g,i)=><option value={g.src} key={`${g.src}-${i}`}>{i+1}. {g.caption||g.alt||'Immagine'}</option>)}</select></label></>}</Section>
      </fieldset><div className="cms-actions"><button className="cms-button" type="submit" value="draft" disabled={busy}>Salva bozza</button><button className="cms-button primary" type="submit" value="publish" disabled={busy}>{save.isPending?'Salvataggio…':'Pubblica'} <ArrowUpRight size={17}/></button>{meta.published&&<a className="cms-plain" href={`/progetti/${p.slug}/`} target="_blank" rel="noreferrer">Apri la scheda online <ArrowUpRight size={14}/></a>}{uploading&&<p role="status">{uploading}</p>}{feedback&&<p role={feedback.error?'alert':'status'} className={feedback.error?'cms-error':'cms-success'}>{feedback.error&&<CircleAlert size={17}/>} {feedback.text}</p>}</div></div>
    </form>
  </main>;
}
export default function Admin(){
  const auth=authClient.useSession();
  const allowedSession=useQuery({...cmsSession,enabled:!!auth.data});
  const [current,setCurrent]=useState<string>(''); const [logoutError,setLogoutError]=useState('');
  const cache=useQueryClient();
  useEffect(()=>{const tag=document.createElement('meta');tag.name='robots';tag.content='noindex,nofollow';document.head.append(tag);document.title='Gestione progetti – Atelier delle Verdure';return()=>tag.remove();},[]);
  async function logout(){setLogoutError('');try{const r=await authClient.signOut();if(r.error)throw r.error;cache.removeQueries({queryKey:orpc.cms.key()});setCurrent('');}catch{setLogoutError('Uscita non riuscita. Riprova.');}}
  if(auth.isPending)return <main className="cms-wrap cms-empty" role="status">Verifica dell’accesso…</main>;
  if(!auth.data)return <Login/>;
  if(allowedSession.isPending)return <main className="cms-wrap cms-empty" role="status">Verifica dei permessi…</main>;
  if(!allowedSession.data)return <main className="cms-login"><section className="cms-login-card"><div className="cms-kicker"><LockKeyhole size={15}/> Area riservata</div><h1>Accesso non disponibile<span>.</span></h1><p>Usa l’account autorizzato per entrare nel pannello.</p><button className="cms-button" onClick={()=>void logout()}><LogOut size={17}/> Esci e cambia account</button>{logoutError&&<p role="alert">{logoutError}</p>}</section></main>;
  return <div className="cms"><header className="cms-header"><div className="cms-wrap"><div className="cms-brand"><img src={editorial.logo} alt="Atelier delle Verdure"/><span>Area riservata</span></div><div className="cms-account"><span>{allowedSession.data.email}</span><button className="cms-plain" onClick={()=>{if(!current||window.confirm('Uscire dal pannello? Le modifiche non salvate andranno perse.'))void logout();}}><LogOut size={16}/> Esci</button>{logoutError&&<p role="alert">{logoutError}</p>}</div></div></header>{current?<EditorLoader key={current} slug={current} back={()=>{setCurrent('');window.scrollTo(0,0);}}/>:<ProjectList open={slug=>{setCurrent(slug);window.scrollTo(0,0);}}/>}</div>;
}
