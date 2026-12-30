#!/bin/bash
# Exports and packs the carried things of the rooms named, or of all five.
set -e
cd "$(dirname "$0")/../.."
py="${ESCAPE_TOOLS:-/opt/escape-tools}/bin/python"
for room in ${@:-archive lesson media afterlight second_copy}; do
  THINGS=$room "$py" art/kit/export.py --room art/things --quality 24 --out "assets/$room/things.bin" | tail -2
  "$py" art/kit/compact.py "assets/$room/things.bin"
done
