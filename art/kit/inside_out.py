"""List closed solids whose faces point inward.

    python art/kit/inside_out.py --room art/media_center

The game draws only the front of a face, so an inside-out solid vanishes
and shows whatever is behind it, while Blender's own previews draw both
sides and look right. A mirrored transform turns a solid inside out too.
Builds the room's stage, prints one line per solid and exits 1 if there is
any."""

import argparse
import importlib
import os
import sys
from pathlib import Path


def sides(geo):
    """The closed shells of a mesh: whether any faces out, whether any faces in."""
    bm = bmesh.new()
    bm.from_mesh(geo)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    done, out, inside = set(), False, False
    for face in bm.faces:
        if face in done:
            continue
        done.add(face)
        stack, shell, closed = [face], [], True
        while stack:
            f = stack.pop()
            shell.append(f)
            for edge in f.edges:
                closed &= len(edge.link_faces) == 2
                for near in edge.link_faces:
                    if near not in done:
                        done.add(near)
                        stack.append(near)
        if not closed or len(shell) < 4:
            continue
        origin, volume = shell[0].verts[0].co.copy(), 0
        for f in shell:
            p = [v.co - origin for v in f.verts]
            volume += sum(p[0].dot(p[i].cross(p[i + 1])) for i in range(1, len(p) - 1))
        out |= volume > 6e-9
        inside |= volume < -6e-9
    bm.free()
    return out, inside


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    args.add_argument("--room", required=True, help="folder with a stage.py")
    room = Path(args.parse_args().room).resolve()
    sys.argv = sys.argv[:1]
    sys.path[:0] = [str(Path(__file__).resolve().parent), str(room)]
    import bpy  # first: it brings bmesh
    import bmesh

    os.chdir(room)
    importlib.import_module("stage").build(True)
    known, bad = {}, 0
    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        if obj.data not in known:
            known[obj.data] = sides(obj.data)
        if known[obj.data][obj.matrix_world.determinant() > 0]:
            bad += 1
            at = ", ".join(f"{v:.2f}" for v in obj.matrix_world.translation)
            print(f"inside out: {obj.data.name} ({obj.active_material.name}) at ({at})")
    print(f"{bad} of {len(bpy.data.objects)} objects are inside out" if bad else f"faces OK ({len(bpy.data.objects)} objects)")
    sys.exit(bad > 0)
