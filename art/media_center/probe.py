"""Pack the faces from probe.cjs: mirrored, 192 px, into assets/media/env.

    python3 art/media_center/probe.py <folder>
"""
from pathlib import Path
import sys

from PIL import Image, ImageOps

out = Path(__file__).resolve().parents[2] / "assets/media/env"
for face in sorted(Path(sys.argv[1]).glob("*.png")):
    image = ImageOps.mirror(Image.open(face).convert("RGB")).resize((192, 192), Image.LANCZOS)
    image.save(out / f"{face.stem}.webp", quality=86, method=6)
