"""Printed pictures for kit props. A room paints its own art atlas, so a
prop can't know where a fabric weave or a book cover sits. The room
registers them once in its stage.py:

    from props import art
    art.register(studio.atlas, {"fabric.booth": (u0, v0, u1, v1), ...})
    art.register(spine_material, {"spines": (...)})

A prop asks with art.get(key) and gets (material, uv), or None when the
room has no such picture; then it falls back to its plain finish."""

_pictures = {}
# Printed material's name -> the same print behind glass, for framed
# pictures (decor.poster_frame). Empty unless the room registers one.
glazed = {}


def register(material, regions):
    for key, uv in regions.items():
        _pictures[key] = (material, uv)


def get(key):
    return _pictures.get(key)


def keys(prefix):
    """Registered keys starting with prefix, e.g. every 'cover.' picture."""
    return sorted(k for k in _pictures if k.startswith(prefix))
