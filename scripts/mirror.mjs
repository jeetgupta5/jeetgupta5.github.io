import {mkdir,writeFile,copyFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {render,minutes} from './markdown.mjs';

export const portfolio='https://jeet-gupta-portfolio.vercel.app';
export const feed=portfolio+'/api/blog';
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const max=(value,n,label,required=false)=>{if(typeof value!=='string'||value.length>n||(required&&!value.trim()))throw Error('Invalid '+label);return value;};
export function normalize(payload, now=new Date()){
 if(!payload||!Array.isArray(payload.blogs)||payload.blogs.length>500)throw Error('Unexpected feed schema');
 const ids=new Set(),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 return payload.blogs.filter(x=>x?.status==='published'&&(!x.publishAt||(typeof x.publishAt==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.publishAt)&&x.publishAt<=today))).map(x=>{
  const id=max(x.id,100,'id',true);if(!/^[a-zA-Z0-9_-]+$/.test(id)||ids.has(id))throw Error('Invalid or duplicate article ID');ids.add(id);
  return {id,title:max(x.title,6000,'title',true),description:max(x.description??'',6000,'description'),category:max(x.category??'',6000,'category'),date:max(x.date??'',100,'date'),content:max(x.content??'',30000,'content')};
 }).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
export function articleUrl(id){return '/articles/'+encodeURIComponent(id)+'/';}
export function primaryUrl(id){return portfolio+'/blog/'+encodeURIComponent(id);}
function layout({title,description,canonical,body}){
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' | Jeet Gupta</title><meta name="description" content="'+escape(description)+'"><link rel="canonical" href="'+escape(canonical)+'"><link rel="stylesheet" href="/assets/main.css"></head><body><a class="skip" href="#main">Skip to content</a><header class="site-header"><nav class="wrap nav" aria-label="Main navigation"><a class="brand" href="/">Jeet Gupta<small>Engineering notes</small></a><div class="nav-links"><a href="/">Articles</a><a href="'+portfolio+'">Portfolio ↗</a><a href="https://github.com/jeetgupta5">GitHub ↗</a></div></nav></header><main class="wrap" id="main">'+body+'</main><footer class="wrap footer"><span>Jeet Gupta</span><a href="'+portfolio+'/blog">Primary blog ↗</a></footer></body></html>';
}
export function indexPage(posts){
 const cards=posts.map(p=>'<article class="post-card"><div class="post-meta"><span>'+escape(p.category||'Engineering')+'</span><span>'+escape(p.date)+'</span></div><h3><a href="'+articleUrl(p.id)+'">'+escape(p.title)+'</a></h3><p>'+escape(p.description)+'</p><div class="post-bottom"><span>'+minutes(p.content)+' min read</span><a class="read" href="'+articleUrl(p.id)+'">Read article →</a></div></article>').join('');
 return layout({title:'Engineering notes',description:'Technical notes on AI, software and data science.',canonical:portfolio+'/blog',body:'<section class="intro"><h1>Engineering notes.</h1><p>Technical articles from my portfolio.</p></section><section class="articles" aria-labelledby="latest"><div class="section-head"><h2 id="latest">Articles</h2><span>'+posts.length+' published</span></div>'+(cards||'<p>No published articles.</p>')+'</section>'});
}
export function articlePage(post){
 const r=render(post.content),toc=r.headings.length?'<nav aria-label="Article contents"><h2>On this page</h2><ul>'+r.headings.map(h=>'<li><a href="#'+h.id+'">'+escape(h.title)+'</a></li>').join('')+'</ul></nav>':'';
 return layout({title:post.title,description:post.description,canonical:primaryUrl(post.id),body:'<article class="article"><a class="back" href="/">← All articles</a><header class="article-head"><div class="eyebrow">'+escape(post.category||'Engineering')+' · '+escape(post.date)+'</div><h1>'+escape(post.title)+'</h1><p class="lede">'+escape(post.description)+'</p><div class="byline">Jeet Gupta · '+minutes(post.content)+' min read</div><p><a href="'+primaryUrl(post.id)+'">Original article on portfolio ↗</a></p></header>'+toc+'<div class="prose">'+r.html+'</div></article>'});
}
export async function fetchPublished(fetcher=fetch){
 const res=await fetcher(feed,{headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!res.ok||!(res.headers.get('content-type')||'').includes('application/json'))throw Error('Portfolio feed unavailable (HTTP '+res.status+')');
 const text=await res.text();if(text.length>4_000_000)throw Error('Feed exceeds size limit');return normalize(JSON.parse(text));
}
async function main(){const posts=await fetchPublished();const out=resolve('mirror-dist');await mkdir(out);await mkdir(join(out,'assets'));await copyFile('assets/main.css',join(out,'assets/main.css'));await writeFile(join(out,'index.html'),indexPage(posts));await writeFile(join(out,'.nojekyll'),'');for(const p of posts){const dir=join(out,'articles',p.id);await mkdir(dir,{recursive:true});await writeFile(join(dir,'index.html'),articlePage(p));}console.log('Built '+posts.length+' published article(s).');}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
