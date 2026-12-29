#!/bin/bash
# Builds the unsigned PopperzIn APK with the plain Android tools (no Gradle project needed).
# Needs ANDROID_HOME with a platform and build-tools. Result: android/out/popperzin-unsigned.apk
set -euo pipefail
cd "$(dirname "$0")"
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | grep -v rc | sort -V | tail -1)
PF="$ANDROID_HOME/platforms/android-35/android.jar"
[ -f "$PF" ] || PF=$(ls -d "$ANDROID_HOME"/platforms/android-*/android.jar | sort -V | tail -1)
echo "tools $BT, platform $PF"
rm -rf out && mkdir -p out/classes out/dex out/assets
cp -r ../site out/assets/site && rm -rf out/assets/site/download
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -I "$PF" --manifest AndroidManifest.xml -A out/assets -0 mp4 -0 webp -0 woff -o out/base.apk out/res.zip
javac -source 11 -target 11 -Xlint:-options -bootclasspath "$PF" -d out/classes $(find src -name '*.java')
"$BT/d8" --release --min-api 23 --lib "$PF" --output out/dex $(find out/classes -name '*.class')
(cd out/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 out/base.apk out/popperzin-unsigned.apk
"$BT/aapt2" dump badging out/popperzin-unsigned.apk | head -8
cp "$BT/lib/apksigner.jar" out/
