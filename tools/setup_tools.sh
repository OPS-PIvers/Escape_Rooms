#!/bin/bash
# Make sure the Blender toolchain for the baked rooms is ready, then print its paths.
#
#   bash tools/setup_tools.sh
#
# The cloud environment's setup script builds the venv in /opt/escape-tools ahead of
# time, so this usually only builds the two light bakers (a few seconds). In a container
# without it, it installs everything (needs network and uv or python3.13).
# Set ESCAPE_TOOLS to use another folder.
set -euo pipefail
cd "$(dirname "$0")/.."

TOOLS="${ESCAPE_TOOLS:-/opt/escape-tools}"
PY="$TOOLS/bin/python"
LIB="$TOOLS/nightlight.so"

if ! "$PY" -c "import bpy, numpy, PIL" 2>/dev/null; then
  echo "Installing bpy, numpy and pillow into $TOOLS"
  if command -v uv >/dev/null; then
    uv python install 3.13
    [ -x "$PY" ] || uv venv --python 3.13 "$TOOLS"
    uv pip install --python "$PY" bpy==5.2.5 numpy==2.5.5 pillow
  else
    [ -x "$PY" ] || python3.13 -m venv "$TOOLS"
    "$PY" -m pip install bpy==5.2.5 numpy==2.5.5 pillow
  fi
fi

if [ ! -e /usr/include/embree4/rtcore.h ]; then
  echo "Installing Embree"
  apt-get update -qq && apt-get install -y -qq libembree-dev
fi

if [ ! -e "$LIB" ] || [ art/kit/irradiance.cpp -nt "$LIB" ]; then
  echo "Building $LIB"
  g++ -O3 -std=c++17 -shared -fPIC -fopenmp art/kit/irradiance.cpp -lembree4 -o "$LIB"
fi

SUN="$TOOLS/daylight.so"
if [ ! -e "$SUN" ] || [ art/kit/daylight.cpp -nt "$SUN" ]; then
  echo "Building $SUN"
  g++ -O3 -march=native -std=c++17 -shared -fPIC -fopenmp art/kit/daylight.cpp -lembree4 -o "$SUN"
fi

echo "python: $PY"
echo "bakers: $LIB (rooms), $SUN (outdoors)"
echo "chrome: ${CHROMIUM_PATH:-Playwright bundled Chromium}"
