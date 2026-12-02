// Yayin derlemesi: repo kaynagi DEGISMEZ; yayina giden kopya _site/ klasorune yazilir.
//  - HTML: yorumlar silinir, bosluk sadelestirilir (conservative), icindeki CSS/JS kucultulur
//  - CSS/JS: yorumlar silinir, kucultulur (yerel degisken adlari kisalir)
//  - SVG: yorumlar silinir
//  - ic dosyalar (scripts/, .github/, README'ler, galeri.json disi gelistirme dosyalari) yayina gitmez
//  - dogrulama dosyalari (yandex_*.html, google*.html) ve robots/llms/sitemap AYNEN kopyalanir
// Kullanim (repo kokunden): node scripts/yayin/derle.mjs   -> _site/
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { minify as htmlMin } from 'html-minifier-terser';
import { transform } from 'esbuild';

const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const CIKIS = path.join(KOK, '_site');

const HARIC = [/^scripts\//, /^\.github\//, /(^|\/)README\.md$/, /^\.gitignore$/, /^_site\//];
const AYNEN = [/^yandex_.*\.html$/, /^google[0-9a-f]+\.html$/, /^robots\.txt$/, /^llms\.txt$/, /^sitemap\.xml$/, /^CNAME$/];

const dosyalar = execSync('git ls-files -z', { cwd: KOK }).toString().split('\0').filter(Boolean)
  .filter(f => !HARIC.some(r => r.test(f)));

fs.rmSync(CIKIS, { recursive: true, force: true });

const HTML_AYAR = {
  removeComments: true, collapseWhitespace: true, conservativeCollapse: true,
  minifyCSS: true, minifyJS: { compress: true, mangle: true, format: { comments: false } },
  keepClosingSlash: true, removeAttributeQuotes: false, removeRedundantAttributes: false,
  removeEmptyAttributes: false, removeOptionalTags: false, decodeEntities: false,
  caseSensitive: true, sortAttributes: false, sortClassName: false,
};

let say = { html: 0, js: 0, css: 0, svg: 0, kopya: 0 }, once = 0, sonra = 0;
for (const f of dosyalar) {
  const kaynak = path.join(KOK, f), hedef = path.join(CIKIS, f);
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  const uz = path.extname(f).toLowerCase();
  if (AYNEN.some(r => r.test(f)) || !['.html', '.js', '.css', '.svg'].includes(uz)) {
    fs.copyFileSync(kaynak, hedef); say.kopya++; continue;
  }
  const metin = fs.readFileSync(kaynak, 'utf8');
  let cikti;
  if (uz === '.html') { cikti = await htmlMin(metin, HTML_AYAR); say.html++; }
  else if (uz === '.js') { cikti = (await transform(metin, { loader: 'js', minify: true, legalComments: 'none', charset: 'utf8' })).code; say.js++; }
  else if (uz === '.css') { cikti = (await transform(metin, { loader: 'css', minify: true, legalComments: 'none', charset: 'utf8' })).code; say.css++; }
  else { cikti = metin.replace(/<!--[\s\S]*?-->/g, ''); say.svg++; }
  once += Buffer.byteLength(metin); sonra += Buffer.byteLength(cikti);
  fs.writeFileSync(hedef, cikti);
}
console.log(`derlendi: ${JSON.stringify(say)}  metin ${Math.round(once / 1024)}KB -> ${Math.round(sonra / 1024)}KB`);
