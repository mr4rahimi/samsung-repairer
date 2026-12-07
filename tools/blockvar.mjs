import fs from 'node:fs'; import path from 'node:path'; import { parse } from 'parse5';
const ROOT='old-site/samsung';
const urls=[...fs.readFileSync(ROOT+'/sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>decodeURIComponent(new URL(m[1]).pathname));
const attr=(n,k)=>(n.attrs||[]).find(a=>a.name===k)?.value||''; const text=n=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(text).join('');
const find=(n,f)=>{if(f(n))return n;for(const c of n.childNodes||[]){const r=find(c,f);if(r)return r;}};
const v={};
for(const u of urls){const doc=parse(fs.readFileSync(path.join(ROOT,u,'index.html'),'utf8'));const col=find(doc,n=>attr(n,'class').startsWith('min-w-0'));if(!col)continue;
 for(const b of col.childNodes.filter(c=>c.tagName)){const k=b.tagName+'.'+attr(b,'class').split(' ').slice(0,3).join('.');const t=text(b).replace(/\s+/g,' ').trim();(v[k]||=new Map()).set(t,(v[k].get(t)||0)+1);}}
for(const [k,m] of Object.entries(v)){const tot=[...m.values()].reduce((a,b)=>a+b,0);if(tot<10)continue;console.log(k,'total',tot,'distinct',m.size);const top=[...m.entries()].sort((a,b)=>b[1]-a[1])[0];if(m.size<tot/2)console.log('   e.g.',top[1],top[0].slice(0,300));}
