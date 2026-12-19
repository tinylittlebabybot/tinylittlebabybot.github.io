#!/bin/zsh
# a still of the page for looking at: shot.sh OUT.png "pull=160&t=0.3" [width height]
# headless chrome's screenshot leaves a canvas empty here, so a copy of the page swaps the canvas for a picture of
# itself (toDataURL) after it's drawn, and that copy is what's photographed.
OUT="$1"; Q="$2"; W="${3:-500}"; H="${4:-1000}"
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
sed 's#</script>#;{const im=new Image();im.src=cv.toDataURL();im.style.cssText="position:absolute;inset:0;width:100%;height:100%";cv.replaceWith(im);}</script>#' ~/who/index.html > /tmp/who_shot.html
"$CH" --headless=new --user-data-dir=/tmp/who-headless --hide-scrollbars --window-size=$W,$H --screenshot="$OUT" "file:///tmp/who_shot.html?$Q" 2>/dev/null
ls -la "$OUT" | awk '{print $5, $9}'
