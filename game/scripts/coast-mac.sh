#!/bin/bash
# Run from game/ after npm ci and npm ci --prefix desktop, on macOS.
set -euo pipefail
[[ $(uname -s) == Darwin ]] || { echo 'Requires macOS'; exit 1; }
mkdir -p .cache release
root=$(mktemp -d "$PWD/.cache/coast-mac-XXXXXXXX")
name=Rich4-Coast-v1.4.2-coast.3-mac-universal.dmg
test ! -e "release/$name"
export RICH4_NO_ASSETS=1 RICH4_PORTABLE=1
export RICH4_DIST="$root/web" RICH4_DESKTOP_OUT="$root/out"
export CSC_IDENTITY_AUTO_DISCOVERY=false
node node_modules/typescript/bin/tsc --noEmit
node --test desktop/local-assets.test.cjs
node node_modules/vite/bin/vite.js build --outDir "$RICH4_DIST" --logLevel warn
test -z "$(find "$RICH4_DIST/assets" -mindepth 1 -type d -print -quit)"
(
  cd desktop
  node node_modules/electron-builder/cli.js --config electron-builder.config.cjs --mac dir --universal --publish never
)
mkdir "$root/image"
app=$(find "$RICH4_DESKTOP_OUT/mac-universal" -maxdepth 1 -name '*.app' -print -quit)
test -n "$app"
mv "$app" "$root/image/大富翁4 港湾版.app"
app="$root/image/大富翁4 港湾版.app"
docs="$app/Contents/Resources/licenses"
mkdir -p "$docs"
cp ../LICENSE ../THIRD_PARTY.md "$docs/"
for dep in node_modules/@fontsource/* node_modules/@capacitor/{core,filesystem,share,screen-orientation} node_modules/{fflate,peerjs,peerjs-js-binarypack,opencc-js,eventemitter3,webrtc-adapter,sdp,@msgpack/msgpack} desktop/node_modules/{ws,tar,yauzl,pend,@isaacs/fs-minipass,minipass,chownr,minizlib,yallist}; do
  for f in "$dep"/LICEN*; do
    if [[ -e "$f" ]]; then
      mkdir -p "$docs/$(basename "$dep")"
      cp -R "$f" "$docs/$(basename "$dep")/"
    fi
  done
done
binary=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Contents/Info.plist")
for f in "$app/Contents/MacOS/$binary" "$app/Contents/Frameworks/Electron Framework.framework/Electron Framework"; do
  lipo -archs "$f"
  lipo "$f" -verify_arch arm64 x86_64
done
codesign --force --deep --sign - --timestamp=none "$app"
codesign --verify --strict --deep --verbose=2 "$app"
test -s "$app/Contents/Resources/dist/index.html"
test -s "$app/Contents/Resources/app.asar"
ln -s /Applications "$root/image/Applications"
cp desktop/MAC.txt "$root/image/使用说明.txt"
hdiutil create -volname 'Rich4 Coast' -srcfolder "$root/image" -fs HFS+ -format UDZO "$root/$name"
hdiutil verify "$root/$name"
mv "$root/$name" release/
cd release
shasum -a 256 "$name" > "$name.sha256"
cat "$name.sha256"
