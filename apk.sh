#!/bin/bash
set -eu
tools=${TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
jar=${JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
mkdir -p build/classes
if [[ -n "${ECJ:-}" ]]; then
 java -jar "$ECJ" -1.8 -proc:none -cp "$jar" -d build/classes android/MainActivity.java android/IslandMotion.java
else
 javac --release 8 -cp "$jar" -d build/classes android/MainActivity.java android/IslandMotion.java
fi
"$tools/d8" --min-api 26 --lib "$jar" --output build build/classes/in/sangam/player/*.class
"$tools/aapt" package -f -I "$jar" -M android/AndroidManifest.xml -S android/res -A dist -F build/raw.apk
(cd build && "$tools/aapt" add raw.apk classes.dex)
"$tools/zipalign" -f 4 build/raw.apk build/aligned.apk
"$tools/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KS_PASS --out Sangam.apk build/aligned.apk
"$tools/apksigner" verify --verbose Sangam.apk
