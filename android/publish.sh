#!/bin/bash
# Публикува готов APK: ./android/publish.sh файл.apk   Слага го в docs/android/ заедно с version.json, който приложението чете.
set -e; D="$(dirname "$0")/../docs/android"; CERT=875b8b5490b630f963be8d45cd4a67907d08c22831970d62ca9c5c326ad835a1
apksigner verify --print-certs "$1" 2>/dev/null | grep -q "SHA-256 digest: $CERT" || { echo "Подписът не е този на приложението: телефоните няма да го приемат." >&2; exit 1; }
B=$(aapt dump badging "$1" | head -1); CODE=$(sed "s/.*versionCode='\([0-9]*\)'.*/\1/" <<<"$B"); NAME=$(sed "s/.*versionName='\([0-9.]*\)'.*/\1/" <<<"$B")
mkdir -p "$D"; cp "$1" "$D/morning-training.apk"; echo "{ \"code\": $CODE, \"name\": \"$NAME\" }" > "$D/version.json"; cat "$D/version.json"
