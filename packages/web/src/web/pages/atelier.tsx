import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Facebook, Instagram, Menu, X, Plus, MapPin } from 'lucide-react';
import raw from '../data/catalog.json';

type Photo = {src:string; alt:string; caption:string; original:string; unavailable?:boolean};
type Project = {slug:string; title:string; cover:string; coverAlt:string; badge:string; cats:string[]; intro:string; gallery:Photo[]; body:string; facts:string; tags:{href:string;label:string}[]; map?:{lat:string;lng:string;title:string}|null};
const data = raw as unknown as {home:string[]; categories:Record<string,string[]>; projects:Record<string,Project>; pages:Record<string,{title:string;html:string}>;logo:string;homeTitle:string};
const categories = [['architettura','Architettura'],['paesaggio','Paesaggio'],['urban-planning','Urban Planning']];
const pages = [['/studio/','Studio'],['/news/','News'],['/press/media/','Media'],['/contatti/','Contatti']];
const studio = 'Atelier delle Verdure';
const allIds = [...new Set([...data.home, ...Object.values(data.categories).flat(), ...Object.keys(data.projects)])].filter(id=>data.projects[id]);
const number = (n:number) => String(n).padStart(2,'0');
const projectPath = (slug:string) => `/progetti/${slug}/`;
const findCat = (cat:string) => categories.find(c=>c[0]===cat)?.[1] ?? cat;
function setPointer(e:MouseEvent<HTMLElement>) {
  if (!window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
  const b=e.currentTarget.getBoundingClientRect(), x=(e.clientX-b.left)/b.width-.5, y=(e.clientY-b.top)/b.height-.5;
  e.currentTarget.style.setProperty('--rx',`${-y*8}deg`); e.currentTarget.style.setProperty('--ry',`${x*8}deg`);
}
function clearPointer(e:MouseEvent<HTMLElement>) { e.currentTarget.style.removeProperty('--rx');e.currentTarget.style.removeProperty('--ry'); }
function Reveal({children,className='',delay=0}:{children:ReactNode;className?:string;delay?:number}) {
  const reduced=useReducedMotion();
  return <motion.div className={className} initial={reduced?false:{y:22,opacity:.25}} whileInView={{y:0,opacity:1}} viewport={{once:true,amount:.12}} transition={{duration:.65,delay,ease:[.22,1,.36,1]}}>{children}</motion.div>;
}
function Header({path}:{path:string}) {
  const [open,setOpen]=useState(false);
  useEffect(()=>{setOpen(false)},[path]);
  useEffect(()=>{const fn=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',fn);return ()=>window.removeEventListener('keydown',fn)},[]);
  const nav=(href:string,label:string)=><Link key={href} href={href} aria-current={path===href?'page':undefined} onClick={()=>setOpen(false)}>{label}</Link>;
  return <header className="site-head"><div className="wrap head-in">
    <Link className="brand" href="/" aria-label={studio}><img src={data.logo} alt={studio}/></Link>
    <button className="menu-button" aria-label={open?'Chiudi menu':'Apri menu'} aria-expanded={open} aria-controls="site-nav" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <nav className={'nav '+(open?'open':'')} id="site-nav" aria-label="Navigazione principale">
      <div className="nav-main">{categories.map(([id,label])=>nav(`/tipologia/${id}/`,label))}</div>
      <div className="nav-pages">{pages.map(([href,label])=>nav(href,label))}</div>
      <div className="social"><a href="https://www.facebook.com/atelierverdure/" aria-label="Facebook" target="_blank" rel="noreferrer"><Facebook size={16}/></a><a href="https://www.instagram.com/atelierdelleverdure/" aria-label="Instagram" target="_blank" rel="noreferrer"><Instagram size={17}/></a></div>
    </nav>
  </div></header>;
}
function Footer() {
  return <footer className="site-foot"><div className="wrap">
    <div className="foot-top"><Link href="/" className="foot-logo"><img src={data.logo} alt={studio}/></Link><a href="mailto:info@atelierdelleverdure.it" className="foot-mail">info@atelierdelleverdure.it <ArrowUpRight/></a><button className="circle up" aria-label="Torna in alto" onClick={()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}><ArrowUp size={20}/></button></div>
    <div className="foot-bottom"><span>Marco Sessa – P.IVA 06040700962</span><div><Link href="/privacy-policy/">Privacy Policy</Link> · <Link href="/cookie-policy-ue/">Cookie Policy</Link></div></div>
  </div></footer>;
}
function Sculpture(){
  return <div className="sculpture" aria-hidden="true" onMouseMove={setPointer} onMouseLeave={clearPointer}>
    <div className="sculpture-grid"/><div className="sculpture-cube">{Array.from({length:6},(_,i)=><i key={i} style={{'--level':i} as React.CSSProperties}><b /></i>)}</div><span className="plot-cross tl">+</span><span className="plot-cross br">+</span>
  </div>;
}
function Hero(){
  const id=data.home[0]!,p=data.projects[id]!;
  const terrace = p.gallery.filter(pic=>pic.caption.trim().toLowerCase()==='terrazzo')[1] ?? p.gallery[0];
  const hero=terrace?.src || p.cover;
  return <section className="wrap hero" aria-labelledby="hero-heading">
    <div className="hero-copy">
      <div className="eyebrow intro-line"><span/> Atelier delle Verdure</div>
      <h1 id="hero-heading" aria-label={data.homeTitle}>Atelier delle <br/><em>Verdure<span>.</span></em></h1>
      <p>Progetti di architettura<br className="desktop-br"/> e paesaggio</p>
      <div className="hero-actions"><a className="scroll-link" href="#progetti"><span className="circle"><ArrowDown size={18}/></span><span>Esplora i progetti</span></a><Sculpture/></div>
    </div>
    <figure className="hero-board">
      <Link href={projectPath(id)} className="hero-tilt" onMouseMove={setPointer} onMouseLeave={clearPointer} aria-label={p.title}>
        <div className="hero-image"><img src={hero} alt={p.title} fetchPriority="high"/><span className="hero-frame"/><span className="hero-open circle"><ArrowUpRight size={27} strokeWidth={1.45}/></span><span className="image-index">01 / {number(data.home.length)}</span></div>
      </Link>
      <figcaption><span><i/> {p.title}</span><span className="hero-cat">{p.cats.map(findCat).join(' / ')}</span></figcaption>
    </figure>
  </section>;
}
function Card({p,i}:{p:Project;i:number}){
  return <Reveal className="card" delay={(i%3)*.075}><Link href={projectPath(p.slug)} onMouseMove={setPointer} onMouseLeave={clearPointer} className="card-link">
    <div className="card-image">{p.cover && <img src={p.cover} alt={p.coverAlt || p.title} loading={i<3?'eager':'lazy'} decoding="async"/>}{p.badge && <span className="card-badge">{p.badge}</span>}<span className="card-arrow circle"><ArrowUpRight size={21}/></span></div>
    <div className="card-caption"><span className="card-no">{number(i+1)}</span><div><h3>{p.title}</h3><p>{p.cats.map(findCat).join(' / ')}</p></div><ArrowUpRight className="card-caption-arrow" size={20} strokeWidth={1.5}/></div>
  </Link></Reveal>;
}
function Archive({mode='home',title='Progetti',ids}:{mode?:'home'|'archive';title?:string;ids?:string[]}){
  const [filter,setFilter]=useState('');
  const [expanded,setExpanded]=useState(mode!=='home');
  const list=filter?(data.categories[filter]??[]): ids ?? (expanded?allIds:data.home);
  return <section className={'archive wrap '+(mode==='home'?'archive-home':'archive-page')} id="progetti" aria-labelledby="archive-heading">
    {mode==='home' && <div className="archive-line eyebrow"><span className="section-num">01 /</span><span>Atelier delle Verdure</span></div>}
    <div className="archive-heading"><div>{mode==='home'?<h2 id="archive-heading">{title}<em>.</em></h2>:<h1 id="archive-heading">{title}<em>.</em></h1>}</div>
    {mode==='home'||title==='Progetti'?<div className="filters" role="group" aria-label="Filtra progetti">{[['','Tutti'],...categories].map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id!)}>{label}</button>)}</div>:<Link className="text-link" href="/progetti/">Tutti i progetti <ArrowUpRight size={17}/></Link>}
    </div>
    <div className="project-grid" key={filter}>
      {list.map((id,i)=>data.projects[id]?<Card key={id} p={data.projects[id]!} i={i}/>:null)}
    </div>
    {mode==='home' && !filter && !expanded && <div className="archive-more"><button className="outline-button" onClick={()=>setExpanded(true)}>Tutti i progetti <Plus size={18}/></button></div>}
  </section>;
}
function Lightbox({gallery,active,setActive}:{gallery:Photo[];active:number;setActive:(n:number|null)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const photo=gallery[active]!;
  const step=(d:number)=>setActive((active+d+gallery.length)%gallery.length);
  useEffect(()=>{dialog.current?.showModal();const old=document.body.style.overflow;document.body.style.overflow='hidden';return ()=>{document.body.style.overflow=old}},[]);
  return <dialog className="lightbox" ref={dialog} onCancel={e=>{e.preventDefault();setActive(null)}} onKeyDown={e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}} onClick={e=>{if(e.target===e.currentTarget)setActive(null)}} aria-label="Galleria fotografica">
    <button className="circle close-light" aria-label="Chiudi galleria" onClick={()=>setActive(null)} autoFocus><X/></button>
    {gallery.length>1&&<button className="circle prev-light" aria-label="Foto precedente" onClick={()=>step(-1)}><ArrowLeft/></button>}
    <figure><img src={photo.src} alt={photo.alt}/><figcaption>{number(active+1)} / {number(gallery.length)} {photo.caption && `— ${photo.caption}`}</figcaption></figure>
    {gallery.length>1&&<button className="circle next-light" aria-label="Foto successiva" onClick={()=>step(1)}><ArrowRight/></button>}
  </dialog>;
}
function ProjectPage({p}:{p:Project}){
  const [photo,setPhoto]=useState<number|null>(null);const gallery=p.gallery.filter(pic=>!pic.unavailable);const index=allIds.indexOf(p.slug);const next=data.projects[allIds[(index+1)%allIds.length] ?? ''];
  return <article className="project-page wrap">
    <div className="project-breadcrumb"><Link href="/progetti/"><ArrowLeft size={17}/> Progetti</Link><span>{number(index+1)} / {number(allIds.length)}</span></div>
    <div className="project-title"><div className="eyebrow">{p.cats.map(findCat).join(' / ')}</div><h1>{p.title}</h1><Link className="circle" href="/progetti/" aria-label="Torna ai progetti"><X size={23}/></Link></div>
    <div className="detail-grid">
      <div className="detail-text">{p.intro&&<p className="detail-intro">{p.intro}</p>}{p.tags.some(t=>t.href.startsWith('/paesaggio/'))&&<div className="tag-list">{p.tags.filter(t=>t.href.startsWith('/paesaggio/')).map(t=><Link key={t.href} href={t.href}>{t.label}</Link>)}</div>}<div className="rich" dangerouslySetInnerHTML={{__html:p.body}}/><div className="rich facts" dangerouslySetInnerHTML={{__html:p.facts}}/>{p.map?.lat&&<a className="map-link" href={`https://www.openstreetmap.org/?mlat=${p.map.lat}&mlon=${p.map.lng}#map=14/${p.map.lat}/${p.map.lng}`} target="_blank" rel="noreferrer"><MapPin size={17}/>{p.map.title}<ArrowUpRight size={15}/></a>}</div>
      <div className="gallery">{gallery.map((pic,i)=><button type="button" className={'gallery-item '+(i===0?'gallery-lead':'')} key={`${pic.src}-${i}`} onClick={()=>setPhoto(i)} aria-label={`Ingrandisci: ${pic.caption||pic.alt||p.title}`}><img src={pic.src} alt={pic.alt} loading={i===0?'eager':'lazy'} decoding="async"/><span className="circle"><Plus size={20}/></span></button>)}{gallery.length<p.gallery.length&&<p className="gallery-note">Alcune immagini non sono disponibili sul sito originale.</p>}</div>
    </div>
    {next && <Link href={projectPath(next.slug)} className="next-project"><div><span className="eyebrow">Progetto successivo</span><h2>{next.title}</h2></div><span className="circle"><ArrowUpRight/></span></Link>}
    {photo!==null&&<Lightbox gallery={gallery} active={photo} setActive={setPhoto}/>}
  </article>;
}
function ContactForm(){
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const d=new FormData(e.currentTarget);window.location.href=`mailto:info@atelierdelleverdure.it?subject=${encodeURIComponent(String(d.get('subject')||''))}&body=${encodeURIComponent(`${d.get('message')||''}\n\n${d.get('name')}\n${d.get('email')}`)}`;}
  return <form className="contact-form" onSubmit={submit}><label>Il tuo nome (richiesto)<input name="name" type="text" autoComplete="name" required/></label><label>La tua email (richiesto)<input name="email" type="email" autoComplete="email" required/></label><label>Oggetto<input name="subject" type="text"/></label><label>Il tuo messaggio<textarea name="message" rows={6}/></label><button className="outline-button" type="submit">Invia <ArrowUpRight size={17}/></button><small>Si apre la tua app di posta.</small></form>;
}
function TextPage({page,path}:{page:{title:string;html:string};path:string}){
  return <article className="text-page wrap"><div className="eyebrow">Atelier delle Verdure</div><h1>{page.title}<em>.</em></h1><div className={'rich page-content page-'+path.split('/').filter(Boolean).at(-1)} dangerouslySetInnerHTML={{__html:page.html}}/>{path==='/contatti/'&&<ContactForm/>}</article>;
}
export function Atelier(){
  const [location,navigate]=useLocation();const path=location==='/'?'/':location.replace(/\/+$/,'')+'/';
  const parts=path.split('/').filter(Boolean); const p=parts[0]==='progetti'&&parts[1]?data.projects[parts[1]]:undefined;
  const category=parts[0]==='tipologia'&&parts[1]&&Object.hasOwn(data.categories,parts[1])?parts[1]:undefined;
  const related=parts.length===2&&['paesaggio','luogo','anno'].includes(parts[0] ?? '')?Object.values(data.projects).filter(p=>p.tags.some(t=>t.href===path)):[];
  const relatedTitle=related[0]?.tags.find(t=>t.href===path)?.label;
  const page=Object.hasOwn(data.pages,path)?data.pages[path]:undefined;
  useLayoutEffect(()=>{if(!window.location.hash)window.scrollTo({top:0,behavior:'instant'});},[path]);
  useEffect(()=>{document.title=path==='/'?data.homeTitle:`${p?.title||page?.title||(category?findCat(category):relatedTitle||'Progetti')} – ${studio}`},[path,p,page,category,relatedTitle]);
  return <div className="atelier"><a className="skip" href="#main-content">Salta al contenuto</a><Header path={path}/><main id="main-content" onClick={e=>{const a=(e.target as HTMLElement).closest<HTMLAnchorElement>('a');if(a&&a.getAttribute('href')?.startsWith('/')&&!a.target&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault();navigate(a.getAttribute('href')!);}}} key={path}>
    {path==='/'?<><Hero/><Archive/></>:p?<ProjectPage p={p}/>:category?<Archive mode="archive" title={findCat(category)} ids={data.categories[category]}/>:path==='/progetti/'?<Archive mode="archive"/>:page?<TextPage page={page} path={path}/>:relatedTitle?<Archive mode="archive" title={relatedTitle} ids={related.map(x=>x.slug)}/>:<div className="wrap text-page"><h1>Pagina non trovata</h1><Link className="text-link" href="/">Torna alla home <ArrowUpRight/></Link></div>}
  </main><Footer/></div>;
}
