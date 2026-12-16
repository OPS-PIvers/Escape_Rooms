"""Blender CLI wrapper. Also supports the standard art/kit/export.py entry point."""

import os
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / "kit"))
from export import export, load_stage

quality = int(sys.argv[-1]) if "--" in sys.argv else 8
target = Path("assets/afterlight/station.bin")
export(load_stage(here).build, target.with_suffix(".tmp"), Path(os.environ.get("ESCAPE_TOOLS", "/opt/escape-tools")) / "nightlight.so", quality)
target.with_suffix(".tmp").replace(target)
