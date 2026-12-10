#!/usr/bin/env bash
# Gera o APK do Futebol Carreira.
# Requisitos: Java 11+, Apktool 2.10 (apktool.jar) e uber-apk-signer 1.3 (signer.jar)
#   https://github.com/iBotPeaches/Apktool/releases
#   https://github.com/patrickfav/uber-apk-signer/releases
# Uso: APKTOOL=/caminho/apktool.jar SIGNER=/caminho/signer.jar ./android/build-apk.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/android/build"
APKTOOL="${APKTOOL:-apktool.jar}"
SIGNER="${SIGNER:-signer.jar}"
VERSION="$(grep versionName "$ROOT/android/apktool.yml" | awk '{print $2}')"
rm -rf "$OUT" && mkdir -p "$OUT/src/assets/www"
cp -r "$ROOT/android/"{AndroidManifest.xml,apktool.yml,res,smali} "$OUT/src/"
( cd "$ROOT" && tar cf - index.html manifest.json icon.svg css fonts js ) | tar xf - -C "$OUT/src/assets/www"
cp "$ROOT/android/www/boot.html" "$OUT/src/assets/www/"
java -jar "$APKTOOL" b "$OUT/src" -o "$OUT/unsigned.apk"
java -jar "$SIGNER" -a "$OUT/unsigned.apk" -o "$OUT/signed"
cp "$OUT"/signed/*.apk "$OUT/Futebol-Carreira-$VERSION.apk"
echo "APK pronto: $OUT/Futebol-Carreira-$VERSION.apk"
