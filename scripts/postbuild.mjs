/* پس از بیلد: فشرده‌سازی از پیش (gzip و brotli) برای gzip_static/brotli_static در nginx.
 * سرور هر درخواست را دوباره فشرده نمی‌کند و TTFB پایین می‌ماند. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const DIST = 'dist';
const EXT = /\.(html|css|js|mjs|xml|txt|json|svg)$/;
let n = 0, raw = 0, br = 0;
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (EXT.test(f.name)) pack(p); } };
function pack(p) {
  const buf = fs.readFileSync(p);
  if (buf.length < 1024) return;
  const b = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } });
  fs.writeFileSync(p + '.br', b);
  fs.writeFileSync(p + '.gz', zlib.gzipSync(buf, { level: 9 }));
  n++; raw += buf.length; br += b.length;
}
walk(DIST);
console.log(`✓ postbuild: ${n} فایل فشرده شد (${(raw / 1e6).toFixed(1)}MB → brotli ${(br / 1e6).toFixed(1)}MB)`);
