"""One-call rebuild + renders for the open Blender (through MCP)."""
import contextlib
import importlib
import io
import traceback

import bpy
import build_cast
import charkit


def go(name, views, folder, studio=False):
    b = io.StringIO()
    r = {}
    try:
        if studio and "STUDIO" in bpy.data.collections:
            c = bpy.data.collections["STUDIO"]
            for o in list(c.objects):
                bpy.data.objects.remove(o)
            bpy.data.collections.remove(c)
        importlib.reload(charkit)
        importlib.reload(build_cast)
        with contextlib.redirect_stdout(b):
            r = build_cast.rebuild(name)
        r["render"] = {v: build_cast.shot(name, v, folder) for v in views}
    except Exception:
        r["error"] = traceback.format_exc()
    r["log"] = [l for l in b.getvalue().splitlines() if "sculpt" in l]
    return r
