#!/bin/sh
set -eu
cd "$(dirname "$0")"
out=../public/sanitizer
mkdir -p "$out"
GOOS=js GOARCH=wasm go build -trimpath -buildvcs=false -ldflags="-s -w -buildid=" -o "$out/preview.wasm" .
root=$(go env GOROOT)
license="$root/LICENSE"
# Homebrew keeps the license one level above libexec.
if [ ! -f "$license" ]; then license="$root/../LICENSE"; fi
cp "$root/lib/wasm/wasm_exec.js" "$license" "$out/"
