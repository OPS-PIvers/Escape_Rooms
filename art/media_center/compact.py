"""Repack the exported room without changing any geometry, art or lighting.

    python3 art/media_center/compact.py /tmp/room.bin assets/media/room.bin

The shared exporter uses gzip level 6. For a distributed copy of a large
room libdeflate's slower level 12 saves space both here and in the base64
download. Browsers still decode it as an ordinary gzip stream.
"""

import argparse
import ctypes as C
from ctypes.util import find_library
import gzip
from pathlib import Path


def compress(raw):
    name = find_library("deflate")
    if not name:
        raise SystemExit("Install libdeflate (Debian libdeflate0) for the optional packing step.")
    lib = C.CDLL(name)

    def signature(fn, result, *args):
        fn.restype, fn.argtypes = result, args
        return fn

    ptr, size = C.c_void_p, C.c_size_t
    allocate = signature(lib.libdeflate_alloc_compressor, ptr, C.c_int)
    encode = signature(lib.libdeflate_gzip_compress, size, ptr, ptr, size, ptr, size)
    release = signature(lib.libdeflate_free_compressor, None, ptr)
    compressor = allocate(12)
    if not compressor:
        raise MemoryError("Could not allocate compressor")
    try:
        out = C.create_string_buffer(len(raw))
        count = encode(compressor, raw, len(raw), out, len(raw))
        if not count or gzip.decompress(out[:count]) != raw:
            raise ValueError("Packed room failed verification")
        return out[:count]
    finally:
        release(compressor)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    original = args.source.read_bytes()
    packed = compress(gzip.decompress(original))
    args.destination.write_bytes(packed)
    print(f"Verified identical scene. {len(original):,} to {len(packed):,} bytes.")
