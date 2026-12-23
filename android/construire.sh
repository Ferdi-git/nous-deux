#!/bin/sh
# Fabrique le widget Android : ./construire.sh <dossier android-34 du SDK> <dossier build-tools> <clé .jks> <fichier du mot de passe> <sortie.apk>
# La clé de signature n'est PAS dans ce dépôt (il est public). Sans la même clé, Android refuse la mise à jour.
set -e
cd "$(dirname "$0")"
T=$(mktemp -d); J="$1/android.jar"; B="$2"
"$B/aapt2" compile --dir res -o "$T/res.zip"
"$B/aapt2" link -I "$J" --manifest AndroidManifest.xml --java "$T/gen" -o "$T/a.apk" "$T/res.zip"
mkdir "$T/classes"
javac -nowarn -encoding UTF-8 --release 11 -cp "$J" -d "$T/classes" $(find src "$T/gen" -name '*.java')
"$B/d8" --release --min-api 26 --lib "$J" --output "$T" $(find "$T/classes" -name '*.class')
(cd "$T" && zip -q a.apk classes.dex)
"$B/zipalign" -f 4 "$T/a.apk" "$T/b.apk"
"$B/apksigner" sign --ks "$3" --ks-pass "file:$4" --out "$5" "$T/b.apk"
"$B/apksigner" verify --print-certs "$5" | head -2
rm -rf "$T"
