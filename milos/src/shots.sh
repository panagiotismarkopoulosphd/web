#!/bin/bash
# Render review screenshots. Needs the two test servers:
#   python3 src/serve_cors.py ../markopoulos-site 8766 &  python3 src/serve_cors.py . 8767 &
cd "$(dirname "$0")/.." && mkdir -p review-shots
python3 - <<'PY'
s=open('index.html').read()
def mk(n,theme,extra=''):
    h=s.replace('<head>','<head><script>localStorage.setItem("theme","%s")</script>'%theme,1)
    i=h.rindex('</body>'); open(n,'w').write(h[:i]+extra+h[i:])
mk('_light.html','light'); mk('_dark.html','dark')
mk('_menu.html','light','<script>document.getElementById("nav-toggle").click()</script>')
PY
C="google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --virtual-time-budget=6000"
Q="?source=http://127.0.0.1:8766/index.html"; U=http://127.0.0.1:8767
$C --window-size=1440,900 --screenshot=review-shots/desktop-light.png "$U/_light.html$Q" 2>/dev/null
$C --window-size=1440,900 --screenshot=review-shots/desktop-dark.png "$U/_dark.html$Q" 2>/dev/null
$C --window-size=1440,11000 --screenshot=review-shots/desktop-full-light.png "$U/_light.html$Q" 2>/dev/null
$C --window-size=1440,11000 --screenshot=review-shots/desktop-full-dark.png "$U/_dark.html$Q" 2>/dev/null
$C --window-size=390,844 --screenshot=review-shots/mobile.png "$U/_light.html$Q" 2>/dev/null
$C --window-size=390,844 --screenshot=review-shots/mobile-menu.png "$U/_menu.html$Q" 2>/dev/null
$C --window-size=390,15000 --screenshot=review-shots/mobile-full.png "$U/_light.html$Q" 2>/dev/null
$C --window-size=390,15000 --screenshot=review-shots/mobile-full-dark.png "$U/_dark.html$Q" 2>/dev/null
rm -f _light.html _dark.html _menu.html
