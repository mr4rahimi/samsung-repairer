/* Commit and push whatever the content editor changed, as the last step of a
 * successful publish.
 *
 *   node scripts/backup-git.mjs
 *
 * Why this exists. The panel writes .md files straight to disk on the server,
 * and nothing ever committed them. On asus-services.com that left 75 modified
 * files sitting uncommitted for weeks: git was described as "the backup" while
 * in fact it was backing up nothing at all, and a lost disk would have taken
 * every article written through the panel with it.
 *
 * Runs AFTER the deploy succeeds, deliberately. What gets committed is then
 * exactly what is live, so the repo is a record of published states rather
 * than a pile of half-finished edits.
 *
 * Never fails the publish. By the time this runs the site is already updated;
 * a missing write key or an offline GitHub is a backup problem, not a
 * publishing one, and blocking on it would only teach people to ignore a red
 * publish log. It reports loudly and exits 0.
 */

import { execFileSync } from 'node:child_process';

const run = (args, opts = {}) =>
  execFileSync('git', args, { encoding: 'utf8', cwd: process.cwd(), ...opts }).trim();

const warn = (msg) => {
  console.log(`\n⚠️  پشتیبان‌گیری گیت انجام نشد: ${msg}`);
  console.log('   سایت با موفقیت منتشر شده و این مشکل روی آن اثری ندارد،');
  console.log('   ولی تا رفعش، تغییرات محتوا فقط روی همین سرور وجود دارند.');
  process.exit(0);
};

let changed;
try {
  changed = run(['status', '--porcelain']);
} catch (e) {
  warn('این پوشه مخزن گیت نیست.');
}

if (!changed) {
  console.log('\n✓ پشتیبان گیت — چیز تازه‌ای برای کامیت نیست.');
  process.exit(0);
}

const files = changed.split('\n').filter(Boolean);
console.log(`\n▶ پشتیبان‌گیری ${files.length} فایل تغییرکرده در گیت`);
for (const f of files.slice(0, 15)) console.log('   ' + f);
if (files.length > 15) console.log(`   … و ${files.length - 15} فایل دیگر`);

/* A commit needs an identity, and a fresh server has none. Set it locally
   rather than globally so nothing else on this box is affected. */
try { run(['config', 'user.email']); } catch {
  run(['config', 'user.email', 'panel@samsung-repairer.ir']);
  run(['config', 'user.name', 'Samsung Panel']);
}

const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');

try {
  run(['add', '-A']);
  run(['commit', '-m', `content: انتشار از پنل — ${stamp}\n\nتغییرات محتواگذار در پنل، بعد از یک انتشار موفق روی samsung-repairer.ir.\nکامیت خودکار توسط scripts/backup-git.mjs.`]);
  console.log('✓ کامیت شد');
} catch (e) {
  warn(`کامیت نشد — ${String(e.stderr || e.message).split('\n')[0]}`);
}

try {
  run(['push', 'origin', 'HEAD']);
  console.log('✓ روی گیت‌هاب پوش شد — نسخه‌ی پشتیبان به‌روز است.');
} catch (e) {
  const msg = String(e.stderr || e.message);
  if (/read-only|denied|publickey|not authorized/i.test(msg)) {
    warn(
      'کلید deploy فقط‌خواندنی است. در گیت‌هاب → Settings → Deploy keys ' +
      'گزینه‌ی «Allow write access» را برای این کلید فعال کنید.\n' +
      '   (کامیت انجام شد و روی سرور محفوظ است؛ فقط پوش نشد.)',
    );
  }
  warn(msg.split('\n')[0]);
}
