import type { APIRoute } from 'astro';
import { spawn } from 'node:child_process';

/* انتشار: گاردها → بیلد → گارد لینک → دیپلوی افزایشی → چک سلامت → پشتیبان گیت.
 *
 * لاگ به‌صورت زنده استریم می‌شود چون کل کار حدود یک دقیقه طول می‌کشد و
 * محتواگذار باید ببیند کجاست، نه اینکه به یک اسپینر خیره شود.
 *
 * ترتیب مهم است: هیچ چیزی آپلود نمی‌شود مگر همه‌ی گاردها سبز شده باشند.
 * اگر check:content یا check:links قرمز شود، سایت زنده دست‌نخورده می‌ماند.
 */

export const prerender = false;

const STEPS: { label: string; cmd: string; args: string[] }[] = [
  /* قیمت CRM → بیلد آسترو → فشرده‌سازی → گاردهای آدرس، برابری سئو و پیوند/نیم‌فاصله (package.json «build»). */
  { label: 'بیلد سایت و گاردها', cmd: 'npm', args: ['run', 'build'] },
  /* سایت روی همین سرور است (docs/14 §۱۴.۹): جابه‌جایی اتمی dist به ریشه‌ی nginx و چک سلامت. */
  { label: 'انتشار روی سرور و بررسی سلامت', cmd: 'node', args: ['scripts/deploy-local.mjs'] },
  /* بعد از انتشار: آنچه کامیت می‌شود دقیقاً همان چیزی است که زنده شده. */
  { label: 'پشتیبان‌گیری در گیت', cmd: 'node', args: ['scripts/backup-git.mjs'] },
];

function run(cmd: string, args: string[], onData: (s: string) => void): Promise<number> {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd: process.cwd(), env: process.env });
    p.stdout.on('data', (b) => onData(b.toString()));
    p.stderr.on('data', (b) => onData(b.toString()));
    p.on('close', (code) => resolve(code ?? 1));
    p.on('error', (e) => { onData(`\n✗ اجرا نشد: ${e.message}\n`); resolve(1); });
  });
}

export const POST: APIRoute = async ({ request }) => {
  // تنها سد CSRF ما (بررسی مبدأ آسترو پشت پراکسی کار نمی‌کند).
  if (request.headers.get('x-panel-publish') !== '1') {
    return new Response('درخواست نامعتبر', { status: 403 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (s: string) => controller.enqueue(enc.encode(s));

      send('شروع انتشار…\n\n');
      let failed = false;

      for (const [i, step] of STEPS.entries()) {
        send(`\n▶ گام ${i + 1} از ${STEPS.length}: ${step.label}\n`);
        const code = await run(step.cmd, step.args, send);
        if (code !== 0) {
          send(`\n✗ «${step.label}» شکست خورد.\n`);
          // اگر قبل از گام آپلود شکست بخورد، سایت زنده اصلاً دست نخورده است.
          send(i < STEPS.length - 1
            ? '  سایت زنده تغییری نکرد. خطای بالا را رفع کنید و دوباره بزنید.\n'
            : '  آپلود ناقص ماند — لاگ بالا را ببینید.\n');
          failed = true;
          break;
        }
      }

      send(failed ? '\n\n=== انتشار ناموفق ===\n' : '\n\n=== انتشار با موفقیت تمام شد ===\n');
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no', // وگرنه nginx بافر می‌کند و لاگ زنده نیست
    },
  });
};
