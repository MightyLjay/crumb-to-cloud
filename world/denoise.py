"""Cleans the grain out of a light picture with Open Image Denoise, the library that ships inside Blender."""

import ctypes as c
import sys
from pathlib import Path

import bpy
import numpy as np


def library():
    home = Path(bpy.app.binary_path).parent
    names = ("OpenImageDenoise.dll",) if sys.platform == "win32" else ("libOpenImageDenoise.dylib", "libOpenImageDenoise.so*")
    for name in names:
        for found in home.rglob(name):
            return c.CDLL(str(found))
    return None


def clean(picture):
    """`picture` is height x width x 3 floats. It comes back unchanged when the library cannot be used."""
    lib = library()
    if lib is None:
        print("BAKE no denoiser found, keeping the grain")
        return picture
    for name, result, args in (
        ("oidnNewDevice", c.c_void_p, [c.c_int]), ("oidnCommitDevice", None, [c.c_void_p]), ("oidnNewFilter", c.c_void_p, [c.c_void_p, c.c_char_p]),
        ("oidnSetSharedFilterImage", None, [c.c_void_p, c.c_char_p, c.c_void_p, c.c_int] + [c.c_size_t] * 5), ("oidnSetFilterBool", None, [c.c_void_p, c.c_char_p, c.c_bool]),
        ("oidnCommitFilter", None, [c.c_void_p]), ("oidnExecuteFilter", None, [c.c_void_p]), ("oidnGetDeviceError", c.c_int, [c.c_void_p, c.POINTER(c.c_char_p)]),
        ("oidnReleaseFilter", None, [c.c_void_p]), ("oidnReleaseDevice", None, [c.c_void_p]),
    ):
        getattr(lib, name).restype, getattr(lib, name).argtypes = result, args
    source = np.ascontiguousarray(picture, dtype=np.float32)
    result = np.zeros_like(source)
    tall, wide = source.shape[:2]
    problem = "?"
    for kind in (b"RTLightmap", b"RT"):  # the first is made for light pictures, but not every Blender has it
        device = lib.oidnNewDevice(1)  # 1: the processor
        lib.oidnCommitDevice(device)
        job = lib.oidnNewFilter(device, kind)
        if job:
            for name, data in ((b"color", source), (b"output", result)):
                lib.oidnSetSharedFilterImage(job, name, data.ctypes.data, 3, wide, tall, 0, 0, 0)  # 3: three floats
            if kind == b"RT":
                lib.oidnSetFilterBool(job, b"hdr", True)
            lib.oidnCommitFilter(job)
            lib.oidnExecuteFilter(job)
        words = c.c_char_p()
        failed = lib.oidnGetDeviceError(device, c.byref(words))
        if job:
            lib.oidnReleaseFilter(job)
        lib.oidnReleaseDevice(device)
        if not failed and job and result.any():
            print("BAKE cleaned with", kind.decode())
            return result
        problem = words.value
    print("BAKE the denoiser refused:", problem)
    return picture
