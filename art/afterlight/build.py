"""Run from the repository root in Blender. Coordinates are east, north, up."""
import sys
from pathlib import Path
sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path('art/night_shift').resolve())]
import studio
studio.portable = True
from export import export
from station import build

quality = int(sys.argv[-1]) if '--' in sys.argv else 8
export(Path('assets/afterlight/station.bin'), Path('/tmp/nightlight.so'), quality, build)
