#!/bin/bash
# Сглобява APK: ANDROID_JAR=път/до/android.jar KEYSTORE=път KEYPASS=парола ./build.sh изход.apk   (нужни са aidl, aapt, dalvik-exchange, zipalign, apksigner, JDK)
set -e; cd "$(dirname "$0")"; O=$(mktemp -d); mkdir -p $O/cls $O/gen
printf 'parcelable android.os.Bundle;\nparcelable android.net.Uri;\n' > $O/fw.aidl; for f in aidl/android/support/customtabs/*.aidl; do aidl -p$O/fw.aidl -Iaidl -o$O/gen $f; done
javac -nowarn --release 8 -cp "$ANDROID_JAR" -d $O/cls src/bg/morningtraining/*.java $O/gen/android/support/customtabs/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=$O/classes.dex $O/cls
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$ANDROID_JAR" -F $O/a.apk
(cd $O && aapt add a.apk classes.dex >/dev/null); zipalign -f 4 $O/a.apk $O/b.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$1" $O/b.apk; rm -r $O
