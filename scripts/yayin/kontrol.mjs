// Yayin kapisi: _site/ kaynakla birebir ayni ICERIGI tasimiyorsa ya da ic not/yorum kaldiysa yayin DURUR (cikis kodu 1).
// Her HTML icin karsilastirilir: title, tum meta (name/property/http-equiv), canonical/hreflang linkleri,
// JSON-LD (ayristirilip derin esitlik), gorunen metin, h1-h3, a[href], img src/alt/srcset.
// Ek: derlenmis HTML/CSS/JS/SVG'de yorum ya da ic ad (scripts/, .py, veriler/) kalmamali.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { parse } from 'node-html-parser';

const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const SITE = path.join(KOK, '_site');
const HARIC = [/^scripts\//, /^\.github\//, /(^|\/)README\.md$/, /^\.gitignore$/, /^_site\//];
const AYNEN = [/^yandex_.*\.html$/, /^google[0-9a-f]+\.html$/];
const hatalar = [];
const hata = (f, m) => hatalar.push(`${f}: ${m}`);

const bosluk = s => (s || '').replace(/\s+/g, ' ').trim();
function ozet(html) {
  const d = parse(html, { comment: false, blockTextElements: { script: true, style: true, pre: true, noscript: true } });
  const ld = d.querySelectorAll('script[type="application/ld+json"]').map(s => JSON.stringify(JSON.parse(s.textContent)));
  // viewport degerini kucultucu "1.0" -> "1" ve bosluksuz yazar; anlam ayni oldugu icin normalize edilir
  const vp = v => v.replace(/\s+/g, '').replace(/=(\d+)\.0\b/g, '=$1');
  const meta = d.querySelectorAll('meta').map(m => ['name', 'property', 'http-equiv', 'charset', 'content']
    .map(a => (a === 'content' && m.getAttribute('name') === 'viewport') ? vp(m.getAttribute(a) ?? '') : (m.getAttribute(a) ?? '')).join('|'));
  const linkler = d.querySelectorAll('link').map(l => [l.getAttribute('rel'), l.getAttribute('href'), l.getAttribute('hreflang') ?? ''].join('|'));
  const govde = d.querySelector('body') || d;
  for (const x of govde.querySelectorAll('script,style,noscript,template')) x.remove();
  return {
    title: bosluk(d.querySelector('title')?.textContent),
    meta: meta.join('\n'), link: linkler.join('\n'), ld: ld.join('\n'),
    basliklar: d.querySelectorAll('h1,h2,h3').map(h => bosluk(h.textContent)).join('\n'),
    metin: bosluk(govde.textContent),
    a: d.querySelectorAll('a').map(a => a.getAttribute('href') ?? '').join('\n'),
    img: d.querySelectorAll('img,source').map(i => [i.getAttribute('src'), i.getAttribute('data-src'), i.getAttribute('srcset'), i.getAttribute('alt')].join('|')).join('\n'),
  };
}

const dosyalar = execSync('git ls-files -z', { cwd: KOK }).toString().split('\0').filter(Boolean).filter(f => !HARIC.some(r => r.test(f)));
let html = 0;
for (const f of dosyalar) {
  const hedef = path.join(SITE, f);
  if (!fs.existsSync(hedef)) { hata(f, 'yayin kopyasinda yok'); continue; }
  const uz = path.extname(f).toLowerCase();
  if (uz === '.html' && !AYNEN.some(r => r.test(f))) {
    html++;
    const a = ozet(fs.readFileSync(path.join(KOK, f), 'utf8')), b = ozet(fs.readFileSync(hedef, 'utf8'));
    for (const k of Object.keys(a)) if (a[k] !== b[k]) {
      let i = 0; while (i < a[k].length && a[k][i] === b[k][i]) i++;
      hata(f, `${k} farkli @${i}: «${a[k].slice(Math.max(0, i - 40), i + 40)}» ≠ «${b[k].slice(Math.max(0, i - 40), i + 40)}»`);
    }
  }
  if (['.html', '.js', '.css', '.svg'].includes(uz) && !AYNEN.some(r => r.test(f))) {
    const s = fs.readFileSync(hedef, 'utf8');
    if (/<!--(?!\[if)/.test(s)) hata(f, 'HTML yorumu kaldi');
    if ((uz === '.css' || uz === '.js') && /\/\*[\s\S]*?\*\//.test(s.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, ''))) hata(f, 'blok yorum kaldi');
    const ic = s.match(/scripts\/[\w-]+\.(py|mjs|js)|\b[\w-]+\.py\b|veriler\//);
    if (ic) hata(f, `ic ad kaldi: ${ic[0]}`);
  }
}
for (const f of ['CNAME', 'robots.txt', 'llms.txt', 'sitemap.xml']) {
  if (fs.existsSync(path.join(KOK, f)) && fs.readFileSync(path.join(KOK, f), 'utf8') !== fs.readFileSync(path.join(SITE, f), 'utf8')) hata(f, 'aynen kopyalanmali');
}
if (fs.existsSync(path.join(SITE, 'scripts')) || fs.existsSync(path.join(SITE, '.github'))) hata('_site', 'ic klasor yayina girmis');

if (hatalar.length) { console.error('YAYIN DURDU (' + hatalar.length + ' sorun):\n' + hatalar.slice(0, 40).join('\n')); process.exit(1); }
console.log(`kontrol TEMIZ: ${dosyalar.length} dosya, ${html} HTML icerik birebir ayni, yorum/ic ad yok`);
