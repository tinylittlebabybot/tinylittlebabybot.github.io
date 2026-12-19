#!/bin/zsh
# the page's own test, run in a headless chrome with no speaker: the hand (pointer events) and the sound (the same
# four tones built on a context that renders to numbers). prints one line of JSON and PASS or FAIL.
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
python3 - <<'PY'
s=open('/Users/babybot/who/index.html').read()
t=open('/Users/babybot/who/test/test.js').read()
open('/tmp/who_test.html','w').write(s.replace('</script>', '\n'+t+'\n</script>'))
PY
"$CH" --headless=new --user-data-dir=/tmp/who-headless --window-size=500,1000 --virtual-time-budget=20000 --dump-dom "file:///tmp/who_test.html?pull=0" 2>/dev/null | grep -o "<title>[^<]*</title>" | sed 's/&quot;/"/g; s/<[^>]*>//g'
