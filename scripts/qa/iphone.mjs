// iPhone (WebKit) denetimi: her sayfada yatay tasma, kart icinde bos alan (>45px), kirik gorsel, 12px alti yazi. Kullanim: node iphone.mjs http://127.0.0.1:8765/  (bir kez: npx playwright install webkit)
import { webkit, devices } from 'playwright';
const base = process.argv[2];
const pages=['index.html','referanslar.html','hakkimizda.html','kutu-harf-tabela.html','totem-tabela.html','bayi-tabelasi.html','hastane-tabela-ve-yonlendirme.html','kamu-kurumu-tabela.html','baski.html','samsun-reklamci-ve-tabelaci.html','bafra-reklamci-ve-tabelaci.html','atakum-reklamci-ve-tabelaci.html','ordu-reklamci-ve-tabelaci.html','sinop-reklamci-ve-tabelaci.html','trabzon-reklamci-ve-tabelaci.html','baski/index.html'];
const b = await webkit.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] });
for (const pg of pages) { const p = await ctx.newPage(); await p.goto(base+pg, {waitUntil:'networkidle'}).catch(()=>{}); await p.waitForTimeout(800);
 const r = await p.evaluate(async () => { const H=document.documentElement.scrollHeight; for(let y=0;y<H;y+=400){scrollTo(0,y); await new Promise(r=>setTimeout(r,60));}
   for (const row of document.querySelectorAll('.ref-isler,[class*=scroll],[class*=track]')) { for(let x=0;x<row.scrollWidth;x+=250){row.scrollLeft=x; await new Promise(r=>setTimeout(r,40));} row.scrollLeft=0; }
   await new Promise(r=>setTimeout(r,1500));
   const vw=document.documentElement.clientWidth; const issues=[];
   if (document.documentElement.scrollWidth>vw+1) issues.push('YATAY TASMA '+document.documentElement.scrollWidth+'>'+vw);
   for (const f of document.querySelectorAll('figure, .work-card, .service-box, .review-card, .feature-box')) { if(!f.offsetParent) continue; const fb=f.getBoundingClientRect(); let bottom=fb.top; for (const c of f.querySelectorAll('*')) { if(!c.offsetParent) continue; const cb=c.getBoundingClientRect(); if(cb.height>0 && c.children.length===0) bottom=Math.max(bottom,cb.bottom); } const gap=Math.round(fb.bottom-bottom); if (gap>45) issues.push('BOSLUK '+gap+'px '+f.className+' '+(f.textContent||'').trim().slice(0,30)); }
   const broken=[...document.images].filter(i=>i.offsetParent && i.complete && i.naturalWidth<=1 && !i.src.startsWith('data:')).length; if(broken) issues.push('KIRIK '+broken);
   const small=[...document.querySelectorAll('p,li,span,a')].filter(e=>e.offsetParent && e.textContent.trim().length>15 && parseFloat(getComputedStyle(e).fontSize)<12).length; if (small>3) issues.push('KUCUK YAZI '+small);
   return [...new Set(issues)].slice(0,8); });
 console.log(pg.padEnd(36), r.length? r.join(' ; ') : 'temiz'); await p.close(); }
await b.close();
