#!/bin/bash
# آزمون ریدایرکت‌ها و پاسخ‌های nginx (deploy/nginx) روی کانتینر محلی: tools/nginx-test.sh [base]
B=${1:-http://127.0.0.1:18080}
pass=0; fail=0
t() { # path expected_code [expected_location]
  local out code loc
  out=$(curl -s -o /dev/null -w "%{http_code} %{redirect_url}" "$B$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1],safe="/?=&"))' "$1")")
  code=${out%% *}; loc=${out#* }; loc=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.unquote(sys.argv[1]))' "$loc")
  if [ "$code" = "$2" ] && { [ -z "$3" ] || [[ "$loc" == *"$3" ]]; }; then pass=$((pass+1)); else fail=$((fail+1)); echo "✗ $1 → $code $loc (انتظار $2 $3)"; fi
}
t / 200; t /samsung-mobile-repairs/ 200; t /blog/page/19/ 200; t /team/ilia-farzaneh/ 200; t /sitemap.xml 200; t /robots.txt 200; t /llms.txt 200
t /blog 301 /blog/; t /no-such-page/ 404; t /404/ 404
t /galaxy-s8-problems/__UPLOAD__/2020/04/smasung-galexy-s8-8.png 301 /images/2020/04/smasung-galexy-s8-8.webp
t /wp-content/uploads/2021/05/Samsung_Logo.svg.webp 301 /logo.webp
t /wp-content/uploads/2024/06/cropped-005930.KS-c814b965-1-180x180.webp 301 /apple-icon.png
t /wp-content/uploads/2024/06/cropped-005930.KS-c814b965-1-32x32.webp 301 /icon.png
t /wp-content/uploads/1999/01/nothing.webp 410; t /wp-content/uploads/x/clip.mp4 410
t /wp-content/uploads/2020/04/photo-300x200.jpg 301 /images/2020/04/photo.webp
t /network-is-not-registered-on-the-samsung-phone/ 301 /not-registered-on-the-network/
t /network-is-not-registered-on-the-samsung-phone/feed/ 301 /not-registered-on-the-network/
t /samsung-phone-bluetooth-not-working/ 301 /bluetooth-problems-in-samsung-phones/
t /samsung-a73-repair/ 301 /samsung-mobile-repairs/; t /samsung-mobile/anything/ 301 /samsung-mobile-repairs/
t /تعمیرات-موبایل-سامسونگ/ 301 /samsung-mobile-repairs/; t /نمایندگی-تعمیرات-موبایل-سامسونگ-2/ 301 /samsung-mobile-repairs/
t /بررسی-سامسونگ-گلکسی-a50s/ 301 /samsung-new-phone/; t /galaxy-s9-and-s9-plus/x/ 301 /samsung-new-phone/
t /تحلیل-و-برسی-گوشی-جدید-سامسونگ-z-flip/ 301 /all-about-samsung-z-flip-7-specifications/; t /samsung-s25/ 301 /samsung-galaxy-s25/; t /z-flip/ 301 /all-about-samsung-z-flip-7-specifications/; t /لپ-تاپ-سامسونگ-9پن/ 301 /samsung-laptop-repairs/
t /خدمات-ما/ 301 /; t /2018/09/ 301 /blog/; t /some-post/style.css 410
t /اینترنت-گوشی-سامسونگ-وصل-است-ولی-کار-نم/ 301 /internet-not-working-on-the-samsung/; t /samsung-phone-lcd-repair/ 301 /samsung-lcd-replacement/; t /lcd-of-galaxy-s10 301 /samsung-lcd-replacement/
t /شماره-نمایندگی-تعمیرات-سامسونگ/ 301 /contact-us/; t /factory-reset-without-erasing-data/ 301 /reset-the-phone-without-deleting-the-data/
t /contact/ 301 /contact-us/; t /about 301 /about-us/; t /blog/page/1/ 301 /blog/
t /sitemap_index.xml 301 /sitemap.xml; t /post-sitemap.xml 301 /sitemap.xml
t /category/تعمیرات-لوازم-خانگی/ 301 /samsung-home-appliance-repairs/; t /category/تعمیر-گوشی/page/2/ 301 /samsung-mobile-repairs/
t /category/uncategorized/ 301 /blog/; t /tag/x/ 301 /blog/; t /author/admin/ 301 /blog/; t /feed/ 301 /blog/
t /comments/feed/ 410; t /android-15/feed/ 301 /android-15/; t /wp-login.php 410; t /.git/config 403
t "/?utm_source=x" 200
t /wp-content/uploads/2023/10/image002-min-300x200.webp 301 /images/2023/10/image002-min-1.webp
t /wp-content/uploads/2023/10/image002-min-1.webp 301 /images/2023/10/image002-min-1.webp
t /wp-content/uploads/2023/10/image002-min-1.jpg 301 /images/2023/10/image002-min-1.webp
echo "✓ $pass درست، ✗ $fail نادرست"
# فشرده و هدرها
curl -s -I -H 'Accept-Encoding: gzip' $B/ | grep -i "content-encoding\|cache-control\|expires\|strict-transport\|content-security" | cut -c1-90
curl -s -I $B/_astro/$(ls dist/_astro | head -1) | grep -i "expires\|cache-control"
[ $fail -eq 0 ]
