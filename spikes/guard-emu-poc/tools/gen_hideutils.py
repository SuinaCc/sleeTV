#!/usr/bin/env python3
"""Generate com/github/catvod/spider/HideUtils.class.

The Guard-protected dex expects a host-provided class `com.github.catvod.spider.HideUtils`
with static methods decrypt/encrypt/calcResult (plain names, direct call sites) AND three
methods whose names are arbitrary Dalvik identifiers (non-Java-identifier Unicode marks)
looked up reflectively via `InitOrigin.i.getDeclaredMethod(<obf name>, ...)`:

  * u+0B39 x7  (String) -> decrypt
  * u+0763 x7  (String) -> encrypt
  * u+0B54 x10 (int[])  -> calcResult

javac cannot declare such names, so we synthesize the class file directly. Each method
just forwards to DexNativeBridge (unidbg-backed shell DexNative natives).
"""
import os
import struct
import sys

OBF_DECRYPT = "\u0b39" * 7
OBF_ENCRYPT = "\u0763" * 7
OBF_CALC = "\u0b54" * 10

S = "Ljava/lang/String;"
IA = "[I"


class CP:
    def __init__(self):
        self.entries = []
        self.index = {}

    def _add(self, key, data):
        if key in self.index:
            return self.index[key]
        idx = len(self.entries) + 1
        self.entries.append(data)
        self.index[key] = idx
        return idx

    def utf8(self, s):
        b = s.encode("utf-8", "surrogatepass")
        return self._add(("utf8", s), b"\x01" + struct.pack(">H", len(b)) + b)

    def clazz(self, name):
        return self._add(("class", name), b"\x07" + struct.pack(">H", self.utf8(name)))

    def nat(self, name, desc):
        return self._add(("nat", name, desc),
                         b"\x0c" + struct.pack(">HH", self.utf8(name), self.utf8(desc)))

    def mref(self, owner, name, desc):
        return self._add(("mref", owner, name, desc),
                         b"\x0a" + struct.pack(">HH", self.clazz(owner), self.nat(name, desc)))

    def render(self):
        return struct.pack(">H", len(self.entries) + 1) + b"".join(self.entries)


def code_attr(cp, code, max_stack, max_locals):
    body = struct.pack(">HHI", max_stack, max_locals, len(code)) + code + struct.pack(">HH", 0, 0)
    return struct.pack(">HI", cp.utf8("Code"), len(body)) + body


def build():
    cp = CP()
    this_cls = cp.clazz("com/github/catvod/spider/HideUtils")
    super_cls = cp.clazz("java/lang/Object")
    bridge = "com/github/catvod/spider/DexNativeBridge"
    obj_init = cp.mref("java/lang/Object", "<init>", "()V")

    methods = []
    # public HideUtils() { super(); }
    init_name = cp.utf8("<init>")
    init_desc = cp.utf8("()V")
    methods.append(struct.pack(">HHHH", 0x0001, init_name, init_desc, 1)
                   + code_attr(cp, b"\x2a\xb7" + struct.pack(">H", obj_init) + b"\xb1", 1, 1))

    def add_static(java_name, desc, bridge_name):
        ref = cp.mref(bridge, bridge_name, desc)
        code = b"\x2a\xb8" + struct.pack(">H", ref) + b"\xb0"
        name_idx = cp.utf8(java_name)
        desc_idx = cp.utf8(desc)
        methods.append(struct.pack(">HHHH", 0x0009, name_idx, desc_idx, 1)
                       + code_attr(cp, code, 1, 1))

    add_static("decrypt", "(" + S + ")" + S, "decrypt")
    add_static("encrypt", "(" + S + ")" + S, "encrypt")
    add_static("calcResult", "(" + IA + ")" + IA, "calcResult")
    add_static(OBF_DECRYPT, "(" + S + ")" + S, "decrypt")
    add_static(OBF_ENCRYPT, "(" + S + ")" + S, "encrypt")
    add_static(OBF_CALC, "(" + IA + ")" + IA, "calcResult")

    out = bytearray()
    out += struct.pack(">IHH", 0xCAFEBABE, 0, 52)
    out += cp.render()
    out += struct.pack(">HHH", 0x0021, this_cls, super_cls)
    out += struct.pack(">H", 0)  # interfaces
    out += struct.pack(">H", 0)  # fields
    out += struct.pack(">H", len(methods)) + b"".join(methods)
    out += struct.pack(">H", 0)  # class attributes
    return bytes(out)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, "work", "classes")
    path = os.path.join(out_dir, "com", "github", "catvod", "spider", "HideUtils.class")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = build()
    with open(path, "wb") as f:
        f.write(data)
    print("wrote", path, len(data), "bytes")


if __name__ == "__main__":
    main()
