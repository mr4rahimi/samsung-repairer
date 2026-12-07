import fs from 'node:fs'; import path from 'node:path'; import { parse } from 'parse5';
const ROOT='old-site/samsung';
const urls=[...fs.readFileSync(ROOT+'/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decodeURIComponent(new URL(m[1]).pathname));
const attr=(n,k)=>(n.attrs||[]).find(a=>a.name===k)?.value||'';
const find=(n,f)=>{if(f(n))return n;for(const c of n.childNodes||[]){const r=find(c,f);if(r)return r;}};
for(const u of urls){const h=fs.readFileSync(path.join(ROOT,u,'index.html'),'utf8');const doc=parse(h);const main=find(doc,n=>n.tagName==='main');
 const top=main.childNodes.filter(c=>c.tagName&&c.tagName!=='script').map(c=>c.tagName+'.'+attr(c,'class').split(' ').slice(0,2).join('.'));
 const hasProse=h.includes('class="prose-fa"'); const art=h.includes('"@type":"Article"');
 if(art) continue;
 console.log(u.padEnd(45), hasProse?'prose':'NOPROSE', top.length, top.slice(0,6).join(' | '));}
