#!/usr/bin/env python3
"""انتشار خودکار مقاله های زمان بندی شده samsung-repairer.ir (برگرفته از tools/scheduled_publish.py اچ پی)

صف:      scheduled/queue.json   (به ترتیب؛ هر بار فقط یک مقاله)
محتوا:   scheduled/<slug>/post.md  و  scheduled/<slug>/img/*  (کپی به public/images/YYYY/MM/)
لینک ها: scheduled/<slug>/links.json   [{file, find, add, pos: after|before|replace}]  (file نسبت به src/content)

  python3 tools/scheduled_publish.py            اجرای کرون
  python3 tools/scheduled_publish.py --status   وضعیت صف
  python3 tools/scheduled_publish.py --check    بررسی بدون نوشتن: فایل ها، لینک ها، تکراری نبودن آدرس

قواعد:
  - همان گام های دکمه انتشار پنل (npm run build با همه گاردها، deploy-local، backup-git).
    اگر گاردی قرمز شود همه فایل ها به حالت قبل برمی گردند و سایت زنده دست نمی خورد.
  - آدرس تازه به reference/old-sitemap-urls.txt و شمار مقاله ها در reference/seo-baseline.json
    اضافه می شود (همان کاری که برای مقاله ویبره دستی انجام شد).
  - اگر محتواگذار در پنل تغییر منتشرنشده دارد یا پنل در حال انتشار است، صبر می کند.
  - حداقل فاصله دو انتشار دو روز است، حتی اگر یکی عقب بیفتد.
"""
import datetime as dt, fcntl, json, os, re, shutil, subprocess, sys, tarfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
Q = ROOT / 'scheduled' / 'queue.json'
CONTENT = ROOT / 'src/content'
ARTICLES = CONTENT / 'articles'
URLS = ROOT / 'reference/old-sitemap-urls.txt'
BASELINE = ROOT / 'reference/seo-baseline.json'
BACKUPS = Path('/root/backups')
TEHRAN = dt.timezone(dt.timedelta(hours=3, minutes=30))
MIN_GAP_DAYS = 2
IDLE_DIRTY_HOURS = 24
ENV = dict(os.environ, SAMSUNG_WEBROOT='/var/www/samsung-repairer.ir',
           PATH='/opt/node-v22.23.2-linux-x64/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin')
FA = str.maketrans('0123456789', '۰۱۲۳۴۵۶۷۸۹')


def log(m):
    print(f"[{dt.datetime.now(TEHRAN):%Y-%m-%d %H:%M}] {m}", flush=True)


def load():
    return json.loads(Q.read_text(encoding='utf8'))


def save(q):
    tmp = Q.with_suffix('.tmp')
    tmp.write_text(json.dumps(q, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    tmp.replace(Q)


def run(cmd, timeout=1800):
    p = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=timeout, env=ENV)
    return p.returncode, p.stdout + p.stderr


def dirty():
    """مسیرهای تغییرکرده بیرون از scheduled/ و فایل داده ای که بیلد خودش می نویسد."""
    _, out = run(['git', '-c', 'core.quotepath=off', 'status', '--porcelain', '--no-renames'])
    paths = [l[3:].strip('"') for l in out.splitlines() if l]
    return [p for p in paths if not p.startswith(('scheduled/', 'tools/scheduled_publish.py', 'src/data/crm-prices.json'))]


def panel_busy():
    for pid in filter(str.isdigit, os.listdir('/proc')):
        try:
            cmd = Path(f'/proc/{pid}/cmdline').read_bytes().replace(b'\0', b' ').decode('utf8', 'replace')
            cwd = os.readlink(f'/proc/{pid}/cwd')
        except OSError:
            continue
        if cwd == str(ROOT) and int(pid) != os.getpid() and re.search(
                r'astro(\.js)? build|scripts/(deploy|check-|fetch-crm|postbuild|backup-git)|npm run', cmd):
            return cmd.strip()
    return None


def item_files(slug):
    src = ROOT / 'scheduled' / slug
    post = (src / 'post.md').read_text(encoding='utf8')
    m = re.search(r'^path: (/[^\s]+/)$', post, re.M)
    if not m or m.group(1) != f'/{slug}/':
        raise ValueError(f'path سرصفحه با slug نمی خواند: {slug}')
    return src, post


def stamp(post, iso):
    return re.sub(r"^(pubDate|modDate|lastmod): .*$", rf"\1: '{iso}'", post, flags=re.M)


def apply(item, iso):
    """فایل ها را می نویسد. برمی گرداند: (فایل های تازه، {فایل ویرایش شده: متن قبلی})."""
    slug = item['slug']
    src, post = item_files(slug)
    new, edited = [], {}
    dst = ARTICLES / f'{slug}.md'
    if not dst.exists():
        new.append(dst)
        dst.write_text(stamp(post, iso), encoding='utf8')
    img_dir = ROOT / 'public/images' / iso[:4] / iso[5:7]
    for f in sorted((src / 'img').glob('*')) if (src / 'img').exists() else []:
        img_dir.mkdir(parents=True, exist_ok=True)
        t = img_dir / f.name
        if not t.exists():
            new.append(t)
            shutil.copy2(f, t)
    # آدرس تازه برای گارد check:urls
    t = URLS.read_text(encoding='utf8')
    if f'/{slug}/' not in t.split():
        edited.setdefault(URLS, t)
        URLS.write_text(t.rstrip('\n') + f'\n/{slug}/\n', encoding='utf8')
    # شمار مقاله ها برای گارد check:parity
    t = BASELINE.read_text(encoding='utf8')
    n = str(len(list(ARTICLES.glob('*.md')))).translate(FA)
    t2 = re.sub(r'مقالات \([۰-۹]+ مقاله\)', f'مقالات ({n} مقاله)', t)
    if t2 != t:
        edited.setdefault(BASELINE, t)
        BASELINE.write_text(t2, encoding='utf8')
    url = f'/{slug}/'
    ok = 0
    links = json.loads((src / 'links.json').read_text(encoding='utf8'))
    for l in links:
        p = CONTENT / l['file']
        if not p.exists():
            log(f"  لینک رد شد، فایل نیست: {l['file']}")
            continue
        t = p.read_bytes().decode('utf8')  # بایتی، تا CRLF فایل های قدیمی دست نخورد
        if f'href="{url}"' in t:
            ok += 1
            continue
        if t.count(l['find']) != 1:
            log(f"  لینک رد شد، متن پیدا نشد یا یکتا نیست ({t.count(l['find'])}): {l['file']}")
            continue
        edited.setdefault(p, t)
        add = {'after': l['find'] + l['add'], 'before': l['add'] + l['find'], 'replace': l['add']}[l['pos']]
        p.write_bytes(t.replace(l['find'], add, 1).encode('utf8'))
        ok += 1
    log(f'  لینک ورودی: {ok} از {len(links)}')
    return new, edited


def rollback(new, edited):
    for p in new:
        p.unlink(missing_ok=True)
    for p, t in edited.items():
        p.write_bytes(t.encode('utf8'))
    left = dirty()
    if left:
        log(f'  بعد از برگشت هنوز تغییر هست: {left}')


def check():
    """بدون نوشتن: هر ردیف صف را بررسی می کند. لینک به مقاله ای از همین صف که هنوز منتشر نشده، تا آن روز معتبر فرض می شود."""
    q = load()['items']
    bad = 0
    known = {p.stem for p in ARTICLES.glob('*.md')} | {p.stem for p in (CONTENT / 'pages').glob('*.md')}
    urls = set(URLS.read_text(encoding='utf8').split())
    for i, it in enumerate(q):
        slug = it['slug']
        try:
            src, post = item_files(slug)
        except Exception as e:
            print('✗', slug, e); bad += 1; continue
        if (ARTICLES / f'{slug}.md').exists() and it['status'] == 'pending':
            print('✗', slug, 'از قبل در سایت هست'); bad += 1
        if f'/{slug}/' in urls and it['status'] == 'pending':
            print('⚠', slug, 'در old-sitemap-urls هست')
        earlier = {x['slug'] for x in q[:i]}
        for h in re.findall(r'href="/([^"#?]*?)/?"', post):
            leaf = h.strip('/').split('/')[-1] if h else ''
            if h and leaf not in known and leaf not in earlier and not h.startswith(('blog', 'team', 'images')):
                print('⚠', slug, 'لینک بیرونی شناخته نشد (check:links قضاوت می کند):', '/' + h + '/')
        for l in json.loads((src / 'links.json').read_text(encoding='utf8')):
            p = CONTENT / l['file']
            if p.exists():
                c = p.read_text(encoding='utf8').count(l['find'])
            else:
                target = l['file'].split('/')[-1][:-3]
                c = (ROOT / 'scheduled' / target / 'post.md').read_text(encoding='utf8').count(l['find']) if target in earlier else -1
            print('✓' if c == 1 else '✗', slug, '←', l['file'], c)
            bad += c != 1
    print('خطا:', bad)
    return 1 if bad else 0


def main():
    if '--status' in sys.argv:
        for i in load()['items']:
            print(i['date'], i['status'].ljust(10), i['slug'], i.get('publishedAt', ''), i.get('lastError', ''))
        return 0
    if '--check' in sys.argv:
        return check()

    lock = open('/var/lock/samsung-scheduled-publish.lock', 'w')
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        return 0

    q = load()
    now = dt.datetime.now(TEHRAN)
    today = now.date().isoformat()
    item = next((i for i in q['items'] if i['status'] in ('pending', 'deploying')), None)
    if not item or item['date'] > today:
        return 0
    done = [i['publishedAt'][:10] for i in q['items'] if i.get('publishedAt')]
    if item['status'] == 'pending' and done:
        gap = (now.date() - dt.date.fromisoformat(max(done))).days
        if gap < MIN_GAP_DAYS:
            return 0

    slug = item['slug']
    busy = panel_busy()
    if busy:
        log(f'{slug}: پنل مشغول انتشار است، بعدا ({busy[:80]})')
        return 0

    iso = f"{now.astimezone(dt.timezone.utc):%Y-%m-%dT%H:%M:00.000Z}"
    new, edited = [], {}
    if item['status'] == 'pending':
        d = dirty()
        if d:
            ages = [time.time() - (ROOT / f).stat().st_mtime for f in d if (ROOT / f).exists()]
            if not ages or min(ages) < IDLE_DIRTY_HOURS * 3600:
                log(f'{slug}: تغییر منتشرنشده در پنل هست، بعدا: {d[:5]}')
                item['lastError'] = 'منتظر تغییر منتشرنشده پنل'
                save(q)
                return 0
            log(f'{slug}: تغییر قدیمی پنل موقتا کنار گذاشته می شود: {d[:5]}')
            code, out = run(['git', 'stash', 'push', '-u', '-m', f'sched-{slug}', '--', *d])
            if code:
                log('  stash نشد: ' + out[-300:])
                return 1
            item['stashed'] = True
            save(q)

        log(f'{slug}: شروع انتشار')
        BACKUPS.mkdir(exist_ok=True)
        links = json.loads((ROOT / 'scheduled' / slug / 'links.json').read_text(encoding='utf8'))
        with tarfile.open(BACKUPS / f'samsung-sched-{slug}-before-{today}.tgz', 'w:gz') as tar:
            for f in sorted({l['file'] for l in links}):
                p = CONTENT / f
                if p.exists():
                    tar.add(p, arcname=f'src/content/{f}')
            for p in (URLS, BASELINE):
                tar.add(p, arcname=str(p.relative_to(ROOT)))
        new, edited = apply(item, iso)

    def unstash():
        if item.pop('stashed', None):
            code, out = run(['git', 'stash', 'pop'])
            log('  تغییر پنل برگشت' if code == 0 else '  ⚠️ stash pop نشد، در git stash مانده: ' + out[-300:])

    def fail(msg):
        log(f'{slug}: ✗ {msg}')
        item['lastError'] = f'{now:%Y-%m-%d %H:%M} {msg.splitlines()[0][:160]}'
        if item['status'] == 'pending':
            rollback(new, edited)
            unstash()
        save(q)
        return 1

    code, out = run(['npm', 'run', 'build'])
    if code:
        return fail(f"npm run build قرمز شد\n{out[-2000:]}")
    if not (ROOT / 'dist' / slug / 'index.html').exists():
        return fail('صفحه در dist ساخته نشد')

    item['status'] = 'deploying'
    save(q)
    code, out = run(['node', 'scripts/deploy-local.mjs'], timeout=600)
    log('  ' + out.strip().replace('\n', ' | ')[-400:])
    if code:
        # فایل ها می مانند (وضعیت deploying)؛ ساعت بعد بیلد و انتشار دوباره امتحان می شود
        return fail('deploy-local ناموفق؛ ساعت بعد دوباره')

    item['status'] = 'published'
    item['publishedAt'] = f'{dt.datetime.now(TEHRAN):%Y-%m-%d %H:%M}'
    item.pop('lastError', None)
    save(q)
    unstash()
    code, out = run(['node', 'scripts/backup-git.mjs'])
    log(f"  backup-git: {'ok' if code == 0 else 'ناموفق ' + out[-200:]}")
    _, code_ = run(['curl', '-sk', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '30',
                    '-H', 'Host: samsung-repairer.ir', f'https://127.0.0.1/{slug}/'])
    log(f'{slug}: ✓ منتشر شد، وضعیت nginx {code_}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
