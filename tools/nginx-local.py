"""کانفیگ آزمایشی nginx از deploy/nginx (بی‌SSL، پورت 8080، ریشه /site/current) برای آزمون در داکر:
   python3 tools/nginx-local.py OUT.conf
   docker run -d --name samsung-nginx-test -p 18080:8080 -v OUT.conf:/etc/nginx/conf.d/default.conf:ro -v $PWD/dist:/site/current:ro hub.hamdocker.ir/library/nginx:alpine
   tools/nginx-test.sh"""
import re, sys
s = open('deploy/nginx/samsung-repairer.ir.conf').read()
blocks = s.split('\nserver {'); head = blocks[0]; main = 'server {' + blocks[3]
main = main.replace('listen 443 ssl;', 'listen 8080;').replace('    listen [::]:443 ssl;\n', '').replace('    http2 on;\n', '')
main = re.sub(r'    ssl_certificate.*\n', '', main).replace('/var/www/samsung-repairer.ir/current', '/site/current')
main = main.replace('/var/log/nginx/samsung-repairer.access.log', '/dev/stdout').replace('/var/log/nginx/samsung-repairer.error.log', '/dev/stderr')
open(sys.argv[1], 'w').write(head + main)
