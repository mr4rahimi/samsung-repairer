import fs from 'node:fs'; import { parse } from 'parse5';
const doc=parse(fs.readFileSync('old-site/samsung/samsung-lcd-replacement/index.html','utf8'));
const attr=(n,k)=>(n.attrs||[]).find(a=>a.name===k)?.value||''; const text=n=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(text).join('');
const find=(n,f)=>{if(f(n))return n;for(const c of n.childNodes||[]){const r=find(c,f);if(r)return r;}};
const all=(n,f,a=[])=>{if(f(n))a.push(n);for(const c of n.childNodes||[])all(c,f,a);return a;};
for(const tag of ['header','footer']){const h=find(doc,n=>n.tagName===tag);console.log('==',tag);
 const seen=new Set();for(const a of all(h,n=>n.tagName==='a')){const k=attr(a,'href')+' | '+text(a).replace(/\s+/g,' ').trim();if(!seen.has(k)){seen.add(k);console.log(' ',decodeURIComponent(k).slice(0,120));}}}
