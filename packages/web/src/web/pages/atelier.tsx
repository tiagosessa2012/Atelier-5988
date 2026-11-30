import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Facebook, Instagram, Menu, X, Plus, Minus, MapPin } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { categories, type Photo, type Project, type Summary, type Tag } from '../../shared/projects';
import { publishedList, publishedProject } from '../queries/projects';
import data from '../data/editorial.json';

const pages = [['/studio/','Studio'],['/news/','News'],['/press/media/','Media'],['/contatti/','Contatti']];
const studio = 'Atelier delle Verdure';
const categoryOrder:Record<string,string[]> = data.categoryOrder;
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
const heroSelection = (projects:Summary[]) => projects.filter(p=>p.feature!==null).sort((a,b)=>a.feature!-b.feature!).map(project=>({project,src:project.hero||project.cover,alt:project.coverAlt||project.title}));
const slideMotion={
  enter:(direction:number)=>({x:`${direction*9}%`, rotateY:direction*-9, scale:1.055, opacity:0}),
  current:{x:0,rotateY:0,scale:1,opacity:1},
  exit:(direction:number)=>({x:`${direction*-6}%`,rotateY:direction*6,scale:.995,opacity:0}),
};
const heroDuration=8500;
function HeroCarousel({heroSlides}:{heroSlides:ReturnType<typeof heroSelection>}){
  const [slide,setSlide]=useState({index:0,direction:1,cycle:0});
  const [visible,setVisible]=useState(()=>!document.hidden);
  const reduced=useReducedMotion();
  const drag=useRef<{x:number;y:number;pointer:number}|null>(null);
  const suppressClick=useRef(0);
  const {project,src,alt}=heroSlides[slide.index % heroSlides.length]!;
  function step(direction:number){setSlide(s=>({direction,index:(s.index+direction+heroSlides.length)%heroSlides.length,cycle:s.cycle+1}));}
  useEffect(()=>{
    const visibility=()=>setVisible(!document.hidden);
    document.addEventListener('visibilitychange',visibility);
    return ()=>document.removeEventListener('visibilitychange',visibility);
  },[]);
  useEffect(()=>{
    if(!visible)return;
    const timer=window.setTimeout(()=>step(1),heroDuration);
    return ()=>window.clearTimeout(timer);
  },[slide.cycle,visible,heroSlides.length]);
  useEffect(()=>{
    const upcoming=heroSlides[(slide.index+1)%heroSlides.length];
    if(upcoming?.src){const img=new Image();img.src=upcoming.src;}
  },[slide.index,heroSlides]);
  const openLabel=`Apri progetto: ${project.title}`;
  return <figure className="hero-board" aria-label="Progetti in evidenza" aria-roledescription="carosello" onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}}}>
    <div className="hero-tilt" onMouseMove={setPointer} onMouseLeave={clearPointer}
      onPointerDown={e=>{if(e.isPrimary&&e.button===0){suppressClick.current=0;drag.current={x:e.clientX,y:e.clientY,pointer:e.pointerId};}}}
      onPointerUp={e=>{const start=drag.current;drag.current=null;if(!start||start.pointer!==e.pointerId)return;const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25){suppressClick.current=performance.now()+420;step(dx<0?1:-1);}}}
      onPointerCancel={()=>{drag.current=null;}}
      onClickCapture={e=>{if(e.detail>0&&performance.now()<suppressClick.current){suppressClick.current=0;e.preventDefault();e.stopPropagation();}}}>
      <div className="hero-image">
        <AnimatePresence initial={false} custom={slide.direction}>
          <motion.div key={src} className="hero-slide" custom={slide.direction} variants={slideMotion} initial={reduced?false:'enter'} animate="current" exit={reduced?{opacity:0,transition:{duration:0}}:'exit'} transition={{duration:reduced?0:.56,ease:[.22,1,.36,1]}}>
            <img src={src} alt={alt} draggable={false} fetchPriority={slide.index===0?'high':'auto'}/>
          </motion.div>
        </AnimatePresence>
        <span className="hero-frame"/>
        <div className="hero-hit-zones">
          <button type="button" aria-label="Progetto precedente" onClick={()=>step(-1)}/>
          <button type="button" aria-label="Progetto successivo" onClick={()=>step(1)}/>
        </div>
        <Link className="hero-on-image-title" href={projectPath(project.slug)} aria-label={openLabel} draggable={false}>
          <motion.span key={project.slug} initial={reduced?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.35,delay:reduced?0:.09}}>{project.title}</motion.span>
        </Link>
        <Link href={projectPath(project.slug)} className="hero-open circle" aria-label={openLabel} draggable={false}><ArrowUpRight size={27} strokeWidth={1.45}/></Link>
      </div>
    </div>
    <div className="hero-timeline" aria-hidden="true">{visible&&<span key={slide.cycle} style={{animationDuration:`${heroDuration}ms`}}/>}</div>
  </figure>;
}
function Hero({heroSlides}:{heroSlides:ReturnType<typeof heroSelection>}){
  return <section className="wrap hero" aria-labelledby="hero-heading">
    <div className="hero-copy">
      <div className="eyebrow intro-line"><span/> Atelier delle Verdure</div>
      <h1 id="hero-heading" aria-label={data.homeTitle}>Atelier delle <br/><em>Verdure<span>.</span></em></h1>
      <p>Progetti di architettura<br className="desktop-br"/> e paesaggio</p>
      <div className="hero-actions"><a className="scroll-link" href="#progetti"><span className="circle"><ArrowDown size={18}/></span><span>Esplora i progetti</span></a><Sculpture/></div>
    </div>
    {heroSlides.length>0&&<HeroCarousel heroSlides={heroSlides}/>}
  </section>;
}
function Card({p,i}:{p:Summary;i:number}){
  return <Reveal className="card" delay={(i%3)*.075}><Link href={projectPath(p.slug)} onMouseMove={setPointer} onMouseLeave={clearPointer} className="card-link">
    <div className="card-image">{p.cover && <img src={p.cover} alt={p.coverAlt || p.title} loading={i<3?'eager':'lazy'} decoding="async"/>}{p.badge && <span className="card-badge">{p.badge}</span>}<span className="card-arrow circle"><ArrowUpRight size={21}/></span></div>
    <div className="card-caption"><span className="card-no">{number(i+1)}</span><div><h3>{p.title}</h3><p>{p.cats.map(findCat).join(' / ')}</p></div><ArrowUpRight className="card-caption-arrow" size={20} strokeWidth={1.5}/></div>
  </Link></Reveal>;
}
function badgeRank(badge:string){
  const tag=badge.toLowerCase().trim();
  return tag==='work in progress'?0:tag==='new photos'?1:2;
}
function latestYear(p:Pick<Project,'tags'>){
  return Math.max(0,...p.tags.filter(tag=>tag.href.startsWith('/anno/')).flatMap(tag=>(tag.label.match(/\b(?:19|20)\d{2}\b/g)??[]).map(Number)));
}
function HomeProjects({projects}:{projects:Summary[]}){
  const homeProjects=[...projects].sort((a,b)=>badgeRank(a.badge)-badgeRank(b.badge)||latestYear(b)-latestYear(a));
  const [expanded,setExpanded]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  function toggleProjects(){
    if(expanded){
      setExpanded(false);
      requestAnimationFrame(()=>toggle.current?.scrollIntoView({block:'nearest',behavior:'instant'}));
    }else setExpanded(true);
  }
  return <section className="archive wrap archive-home" id="progetti" aria-label="Progetti">
    <div className="project-grid" id="home-project-grid">
      {homeProjects.slice(0,expanded?12:6).map((p,i)=><Card key={p.slug} p={p} i={i}/>)}
    </div>
    {homeProjects.length>6&&<div className="archive-more"><button ref={toggle} type="button" className="outline-button" aria-expanded={expanded} aria-controls="home-project-grid" onClick={toggleProjects}>{expanded?<>Mostra meno <Minus size={18}/></>:<>Esplora altro <Plus size={18}/></>}</button></div>}
  </section>;
}
function inCategory(projects:Summary[], cat:string) {
  const rank = new Map((categoryOrder[cat]??[]).map((id,i)=>[id,i]));
  return projects.filter(p=>p.cats.includes(cat)).sort((a,b)=>(rank.get(a.slug)??999999)-(rank.get(b.slug)??999999));
}
function Archive({title='Progetti',projects}:{title?:string;projects:Summary[]}){
  const [filter,setFilter]=useState('');
  const list=filter?inCategory(projects,filter):projects;
  return <section className="archive wrap archive-page" id="progetti" aria-labelledby="archive-heading">
    <div className="archive-heading"><div><h1 id="archive-heading">{title}<em>.</em></h1></div>
    {title==='Progetti'?<div className="filters" role="group" aria-label="Filtra progetti">{[['','Tutti'],...categories].map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id!)}>{label}</button>)}</div>:<Link className="text-link" href="/progetti/">Tutti i progetti <ArrowUpRight size={17}/></Link>}
    </div>
    <div className="project-grid" key={filter}>
      {list.map((p,i)=><Card key={p.slug} p={p} i={i}/>)}
    </div>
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
const visibleTag=(t:Tag,p:Project)=>t.href.startsWith('/paesaggio/')||(t.href.startsWith('/anno/')&&!p.facts.includes(t.href));
function ProjectPage({p,projects}:{p:Project;projects:Summary[]}){
  const [photo,setPhoto]=useState<number|null>(null);const gallery=p.gallery.filter(pic=>!pic.unavailable);const index=projects.findIndex(item=>item.slug===p.slug);const next=projects.length>1?projects[(index+1)%projects.length]:undefined;
  return <article className="project-page wrap">
    <div className="project-breadcrumb"><Link href="/progetti/"><ArrowLeft size={17}/> Progetti</Link><span>{number(index+1)} / {number(projects.length)}</span></div>
    <div className="project-title"><div className="eyebrow">{p.cats.map(findCat).join(' / ')}</div><h1>{p.title}</h1><Link className="circle" href="/progetti/" aria-label="Torna ai progetti"><X size={23}/></Link></div>
    <div className="detail-grid">
      <div className="detail-text">{p.intro&&<p className="detail-intro">{p.intro}</p>}{p.tags.some(t=>visibleTag(t,p))&&<div className="tag-list">{p.tags.filter(t=>visibleTag(t,p)).map(t=><Link key={t.href} href={t.href}>{t.label}</Link>)}</div>}<div className="rich" dangerouslySetInnerHTML={{__html:p.body}}/><div className="rich facts" dangerouslySetInnerHTML={{__html:p.facts}}/>{p.map?.lat&&<a className="map-link" href={`https://www.openstreetmap.org/?mlat=${p.map.lat}&mlon=${p.map.lng}#map=14/${p.map.lat}/${p.map.lng}`} target="_blank" rel="noreferrer"><MapPin size={17}/>{p.map.title}<ArrowUpRight size={15}/></a>}</div>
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
  const parts=path.split('/').filter(Boolean);
  const slug=parts[0]==='progetti'&&parts.length===2&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(parts[1]!)?parts[1]! : '';
  const catalog=useQuery(publishedList);
  const detail=useQuery(publishedProject(slug));
  const projects=catalog.data??[];
  const p=detail.data;
  const category=parts[0]==='tipologia'&&parts.length===2&&categories.some(([id])=>id===parts[1])?parts[1]:undefined;
  const isTag=parts.length===2&&['paesaggio','luogo','anno'].includes(parts[0] ?? '');
  const related=isTag?projects.filter(p=>p.tags.some(t=>t.href===path)):[];
  const relatedTitle=related[0]?.tags.find(t=>t.href===path)?.label;
  const page=Object.hasOwn(data.pages,path)?data.pages[path as keyof typeof data.pages]:undefined;
  useLayoutEffect(()=>{if(!window.location.hash)window.scrollTo({top:0,behavior:'instant'});},[path]);
  useEffect(()=>{document.title=path==='/'?data.homeTitle:`${p?.title||page?.title||(category?findCat(category):relatedTitle||'Progetti')} – ${studio}`},[path,p,page,category,relatedTitle]);
  const loading=catalog.isPending||!!slug&&detail.isPending;
  const failed=catalog.isError||!!slug&&detail.isError;
  return <div className="atelier"><a className="skip" href="#main-content">Salta al contenuto</a><Header path={path}/><main id="main-content" onClick={e=>{const a=(e.target as HTMLElement).closest<HTMLAnchorElement>('a');if(a&&a.getAttribute('href')?.startsWith('/')&&!a.target&&!e.defaultPrevented&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault();navigate(a.getAttribute('href')!);}}} key={path}>
    {page?<TextPage page={page} path={path}/>:loading?<div className="wrap atelier-loading" role="status">Caricamento progetti…</div>:failed?<div className="wrap atelier-loading" role="alert">Non è stato possibile caricare i progetti. <button className="text-link" onClick={()=>{void catalog.refetch();if(slug)void detail.refetch();}}>Riprova</button></div>:path==='/'?<><Hero heroSlides={heroSelection(projects)}/><HomeProjects projects={projects}/></>:p?<ProjectPage p={p} projects={projects}/>:category?<Archive title={findCat(category)} projects={inCategory(projects,category)}/>:path==='/progetti/'?<Archive projects={projects}/>:relatedTitle?<Archive title={relatedTitle} projects={related}/>:<div className="wrap text-page"><h1>Pagina non trovata</h1><Link className="text-link" href="/">Torna alla home <ArrowUpRight/></Link></div>}
  </main><Footer/></div>;
}
