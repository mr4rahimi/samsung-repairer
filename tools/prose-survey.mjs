import fs from 'node:fs'; import path from 'node:path'; import { parse } from 'parse5';
const ROOT='old-site/samsung';
const urls=[...fs.readFileSync(ROOT+'/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decodeURIComponent(new URL(m[1]).pathname));
const attr=(n,k)=>(n.attrs||[]).find(a=>a.name===k)?.value||'';
const find=(n,f)=>{if(f(n))return n;for(const c of n.childNodes||[]){const r=find(c,f);if(r)return r;}};
const tags={},cls={},attrs={};let pages=0;
const walk=(n)=>{for(const c of n.childNodes||[]){if(!c.tagName)continue;tags[c.tagName]=(tags[c.tagName]||0)+1;for(const a of c.attrs){attrs[c.tagName+'@'+a.name]=(attrs[c.tagName+'@'+a.name]||0)+1;if(a.name==='class')for(const k of a.value.split(/\s+/))cls[k]=(cls[k]||0)+1;}walk(c);}};
for(const u of urls){const doc=parse(fs.readFileSync(path.join(ROOT,u,'index.html'),'utf8'));const p=find(doc,n=>attr(n,'class')==='prose-fa');if(!p)continue;pages++;walk(p);}
console.log('pages',pages);console.log(Object.entries(tags).sort((a,b)=>b[1]-a[1]).map(x=>x.join(':')).join(' '));
console.log(Object.entries(attrs).sort((a,b)=>b[1]-a[1]).map(x=>x.join(':')).join(' '));
console.log('classes',Object.keys(cls).length);console.log(Object.entries(cls).sort((a,b)=>b[1]-a[1]).slice(0,80).map(x=>x.join(':')).join(' '));
