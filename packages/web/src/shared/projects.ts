export type Photo = {src:string; alt:string; caption:string; original:string; unavailable?:boolean};
export type Tag = {href:string;label:string};
export type Project = {slug:string; title:string; cover:string; coverAlt:string; badge:string; cats:string[]; intro:string; gallery:Photo[]; body:string; facts:string; tags:Tag[]; map?:{lat:string;lng:string;title:string}|null; feature:number|null; hero:string};
export type Summary = Pick<Project,'slug'|'title'|'cover'|'coverAlt'|'badge'|'cats'|'tags'|'feature'|'hero'>;
export const categories = [['architettura','Architettura'],['paesaggio','Paesaggio'],['urban-planning','Urban Planning']] as const;
export const slugify = (text:string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const isYear = (t:Tag) => t.href.startsWith('/anno/');
export const blankProject = ():Project => ({slug:'',title:'',cover:'',coverAlt:'',badge:'',cats:[],intro:'',gallery:[],body:'',facts:'',tags:[],feature:null,hero:''});
