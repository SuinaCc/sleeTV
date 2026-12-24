#!/usr/bin/env python3
"""Generate minimal Android API stubs for guard-emu-poc JVM PoC.

Scans work/dexdump_d.txt (from dexdump -d) for every referenced android.* class,
method and field, and generates compilable Java stubs under shim-src-gen/ for any
class not already hand-written in shim-src/. Existing classes are reported with
their missing method/field references for manual patching.
"""
import os
import re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIS = os.path.join(ROOT, "work", "dexdump_d.txt")
DUMP = os.path.join(ROOT, "work", "dexdump.txt")
SHIM = os.path.join(ROOT, "shim-src")
GEN = os.path.join(ROOT, "shim-src-gen")

PRIMS = {"V": "void", "Z": "boolean", "B": "byte", "S": "short", "C": "char",
         "I": "int", "J": "long", "F": "float", "D": "double"}
DEFAULT = {"boolean": "false", "byte": "(byte)0", "short": "(short)0", "char": "'\\0'",
           "int": "0", "long": "0L", "float": "0f", "double": "0d", "void": ""}

INTERFACE_PARENTS = {
    "android.text.Editable": "java.lang.CharSequence",
    "android.widget.ListAdapter": "android.widget.Adapter",
    "android.widget.SpinnerAdapter": "android.widget.Adapter",
}

IMPLS = {
    "android.widget.ArrayAdapter": ["android.widget.ListAdapter", "android.widget.SpinnerAdapter"],
}

INTERFACES = {
    "android.content.DialogInterface",
    "android.content.DialogInterface$OnClickListener",
    "android.content.DialogInterface$OnCancelListener",
    "android.content.DialogInterface$OnDismissListener",
    "android.content.DialogInterface$OnShowListener",
    "android.view.View$OnClickListener",
    "android.view.View$OnFocusChangeListener",
    "android.view.View$OnKeyListener",
    "android.view.View$OnLongClickListener",
    "android.view.View$OnTouchListener",
    "android.text.Editable",
    "android.widget.ListAdapter",
    "android.widget.SpinnerAdapter",
    "android.widget.Adapter",
    "android.webkit.WebResourceRequest",
    "android.graphics.drawable.Drawable$Callback",
    "android.content.ComponentCallbacks",
    "android.view.ViewParent",
    "android.database.Cursor",
    "android.os.IBinder",
}

PARENTS = {
    "android.content.ContextWrapper": "android.content.Context",
    "android.app.Application": "android.content.ContextWrapper",
    "android.app.Activity": "android.content.ContextWrapper",
    "android.app.Service": "android.content.ContextWrapper",
    "android.view.ViewGroup": "android.view.View",
    "android.view.ViewGroup$LayoutParams": "java.lang.Object",
    "android.view.ViewGroup$MarginLayoutParams": "android.view.ViewGroup$LayoutParams",
    "android.view.WindowManager$LayoutParams": "android.view.ViewGroup$LayoutParams",
    "android.widget.LinearLayout": "android.view.ViewGroup",
    "android.widget.LinearLayout$LayoutParams": "android.view.ViewGroup$MarginLayoutParams",
    "android.widget.FrameLayout": "android.view.ViewGroup",
    "android.widget.FrameLayout$LayoutParams": "android.view.ViewGroup$MarginLayoutParams",
    "android.widget.RelativeLayout": "android.view.ViewGroup",
    "android.widget.RelativeLayout$LayoutParams": "android.view.ViewGroup$MarginLayoutParams",
    "android.widget.ScrollView": "android.widget.FrameLayout",
    "android.widget.HorizontalScrollView": "android.widget.FrameLayout",
    "android.widget.TextView": "android.view.View",
    "android.widget.Button": "android.widget.TextView",
    "android.widget.EditText": "android.widget.TextView",
    "android.widget.ImageView": "android.view.View",
    "android.widget.ProgressBar": "android.view.View",
    "android.widget.ImageButton": "android.widget.ImageView",
    "android.webkit.WebView": "android.view.ViewGroup",
    "android.app.AlertDialog": "android.app.Dialog",
    "android.app.ProgressDialog": "android.app.Dialog",
    "android.graphics.drawable.ColorDrawable": "android.graphics.drawable.Drawable",
    "android.graphics.drawable.GradientDrawable": "android.graphics.drawable.Drawable",
    "android.graphics.drawable.StateListDrawable": "android.graphics.drawable.Drawable",
    "android.graphics.drawable.BitmapDrawable": "android.graphics.drawable.Drawable",
    "android.content.res.Resources$Theme": "java.lang.Object",
    "android.os.HandlerThread": "java.lang.Thread",
    "android.content.ContextThemeWrapper": "android.content.ContextWrapper",
    "android.view.ContextThemeWrapper": "android.content.ContextWrapper",
    "android.content.MutableContextWrapper": "android.content.ContextWrapper",
}


def jtype(desc):
    if desc.startswith("["):
        dims = 0
        while desc.startswith("["):
            dims += 1
            desc = desc[1:]
        return jtype(desc) + "[]" * dims
    if desc.startswith("L") and desc.endswith(";"):
        return desc[1:-1].replace("/", ".").replace("$", ".")
    return PRIMS[desc]


def parse_sig(sig):
    m = re.match(r"^\((.*)\)(.+)$", sig)
    if not m:
        return None
    args_s, ret_s = m.group(1), m.group(2)
    args = []
    i = 0
    while i < len(args_s):
        if args_s[i] == "[":
            j = i
            while args_s[j] == "[":
                j += 1
            if args_s[j] == "L":
                j = args_s.index(";", j)
            args.append(args_s[i:j + 1])
            i = j + 1
        elif args_s[i] == "L":
            j = args_s.index(";", i)
            args.append(args_s[i:j + 1])
            i = j + 1
        else:
            args.append(args_s[i])
            i += 1
    return args, ret_s


# ---- existing shim classes ----
SKIP_NESTED = {
    "android.os.Build$VERSION", "android.os.Build$VERSION_CODES",
    "android.content.SharedPreferences$Editor",
    "android.content.pm.PackageManager$NameNotFoundException",
    "android.text.TextUtils$TruncateAt",
}

existing = set(SKIP_NESTED)
for dirpath, _, files in os.walk(SHIM):
    for f in files:
        if f.endswith(".java"):
            rel = os.path.relpath(os.path.join(dirpath, f), SHIM)[:-5].replace(os.sep, ".")
            existing.add(rel)

# ---- parse refs ----
cls_re = re.compile(r"Landroid/([A-Za-z0-9_/$]+);")
method_re = re.compile(
    r"\|[0-9a-f]+:\s+(invoke-[a-z-]+)\s+\{[^}]*\},\s+Landroid/([A-Za-z0-9_/$]+);\.([A-Za-z0-9_$<>]+):(\([^)]*\)[^ ]+?)\s+//\s+method@")
field_re = re.compile(
    r"\|[0-9a-f]+:\s+(sget|sput|iget|iput)(?:-[a-z-]+)?\s+[^,]+,\s+Landroid/([A-Za-z0-9_/$]+);\.([A-Za-z0-9_$]+):([^ ]+)\s+//\s+field@")

classes = set()
# methods[cls][(name, sig)] = is_static
methods = defaultdict(dict)
# fields[cls][name] = (desc, is_static)
fields = defaultdict(dict)

with open(DIS, "r", encoding="utf-8", errors="ignore") as fh:
    for line in fh:
        if "Landroid/" not in line:
            continue
        for m in cls_re.finditer(line):
            classes.add("android." + m.group(1).replace("/", "."))
        m = method_re.search(line)
        if m:
            kind, cls, name, sig = m.group(1), "android." + m.group(2).replace("/", "."), m.group(3), m.group(4)
            if name == "<init>":
                methods[cls][("<init>", sig)] = False
            else:
                is_static = kind == "invoke-static"
                prev = methods[cls].get((name, sig))
                methods[cls][(name, sig)] = is_static if prev is None else (prev or is_static)
        m = field_re.search(line)
        if m:
            op, cls, name, desc = m.group(1), "android." + m.group(2).replace("/", "."), m.group(3), m.group(4)
            fields[cls][name] = (desc, op.startswith("s"))

# ensure superclasses/interfaces exist too
for c in list(classes):
    p = PARENTS.get(c)
    if p and not p.startswith("java."):
        classes.add(p)
for i in INTERFACES:
    if i.startswith("android."):
        classes.add(i)

print(f"referenced android classes: {len(classes)}, existing shims: {len(existing)}")
missing = sorted(c for c in classes if c not in existing)
print(f"to generate: {len(missing)}")
print("missing:", ", ".join(missing))

# ---- report missing members on existing shims (cannot introspect bytecode easily; just count) ----
existing_refs = {c: (len(methods.get(c, {})), len(fields.get(c, {}))) for c in sorted(classes) if c in existing}
print("existing ref counts (methods, fields):")
for k, v in existing_refs.items():
    print("  ", k, v)


def class_parts(cls):
    """Return (outer_cls, nested_simple_name_or_None)."""
    if "$" in cls:
        outer, inner = cls.rsplit("$", 1)
        return outer, inner
    return cls, None


def gen_members(cls, indent, nested_defs_map, simple_override=None):
    """Generate class/interface body lines (without outer wrapper)."""
    lines = []
    pad = " " * indent
    _, inner = class_parts(cls)
    simple = simple_override or (inner if inner else cls.rsplit(".", 1)[1])
    is_nested = inner is not None

    if cls in INTERFACES:
        ip = INTERFACE_PARENTS.get(cls)
        ext = f" extends {ip.replace('$', '.')}" if ip else ""
        head = "public interface " if not is_nested else "public interface "
        # nested member interfaces are implicitly static; 'public interface' inside class is valid
        lines.append(f"{pad}{head}{simple}{ext} {{")
        for (name, sig) in sorted(methods.get(cls, {})):
            if name in ("<init>", "<clinit>"):
                continue
            parsed = parse_sig(sig)
            if not parsed:
                continue
            args, ret = parsed
            params = ", ".join(f"{jtype(a)} a{i}" for i, a in enumerate(args)) if args else ""
            lines.append(f"{pad}    {jtype(ret)} {name}({params});")
        via = [n for n in nested_defs_map.get(cls, [])]
        for ncls in via:
            lines.extend(gen_members(ncls, indent + 4, nested_defs_map))
        lines.append(f"{pad}}}")
        return lines

    parent = PARENTS.get(cls, "java.lang.Object").replace("$", ".")
    if parent.startswith("android.") and parent not in classes and parent.replace(".", "$") not in classes:
        parent = "java.lang.Object"
    impl = IMPLS.get(cls)
    impl_s = ""
    if impl:
        impl_s = " implements " + ", ".join(x.replace("$", ".") for x in impl)
    static_kw = "static " if is_nested else ""
    lines.append(f"{pad}public {static_kw}class {simple} extends {parent}{impl_s} {{")
    seen_ctors = set()
    for (name, sig) in sorted(methods.get(cls, {})):
        if name == "<init>":
            parsed = parse_sig(sig)
            if not parsed:
                continue
            args, _ = parsed
            key = tuple(args)
            if key in seen_ctors:
                continue
            seen_ctors.add(key)
            params = ", ".join(f"{jtype(a)} a{i}" for i, a in enumerate(args))
            lines.append(f"{pad}    public {simple}({params}) {{}}")
    if () not in seen_ctors:
        lines.append(f"{pad}    public {simple}() {{}}")
    for (name, _sig), is_static in sorted(methods.get(cls, {}).items()):
        if name in ("<init>", "<clinit>"):
            continue
        parsed = parse_sig(_sig)
        if not parsed:
            continue
        args, ret = parsed
        params = ", ".join(f"{jtype(a)} a{i}" for i, a in enumerate(args))
        rt = jtype(ret)
        if rt == "void":
            body = ""
        elif rt in DEFAULT and DEFAULT[rt]:
            body = f"return {DEFAULT[rt]};"
        else:
            body = "return null;"
        mod = "static " if is_static else ""
        lines.append(f"{pad}    public {mod}{rt} {name}({params}) {{ {body} }}")
    for fname, (desc, is_static) in sorted(fields.get(cls, {}).items()):
        ft = jtype(desc)
        if ft in DEFAULT and DEFAULT[ft]:
            val = f" = {DEFAULT[ft]};"
        else:
            val = " = null;"
        mod = "static " if is_static else ""
        lines.append(f"{pad}    public {mod}{ft} {fname}{val}")
    if impl:
        own = {k for k in methods.get(cls, {})}
        stack = list(impl)
        while stack:
            iface = stack.pop()
            for (iname, isig), _st in sorted(methods.get(iface, {}).items()):
                if iname in ("<init>", "<clinit>") or (iname, isig) in own:
                    continue
                parsed = parse_sig(isig)
                if not parsed:
                    continue
                iargs, iret = parsed
                iparams = ", ".join(f"{jtype(a)} a{i}" for i, a in enumerate(iargs))
                irt = jtype(iret)
                ibody = "" if irt == "void" else (f"return {DEFAULT[irt]};" if irt in DEFAULT and DEFAULT[irt] else "return null;")
                lines.append(f"{pad}    public {irt} {iname}({iparams}) {{ {ibody} }}")
                own.add((iname, isig))
            ip2 = INTERFACE_PARENTS.get(iface)
            if ip2:
                stack.append(ip2)
    for ncls in nested_defs_map.get(cls, []):
        lines.extend(gen_members(ncls, indent + 4, nested_defs_map))
    lines.append(f"{pad}}}")
    return lines


# Build nesting map: outer -> [nested classes]
to_gen = [c for c in sorted(classes) if c not in existing]
nested_defs = defaultdict(list)
outer_defs = []
for c in to_gen:
    outer, inner = class_parts(c)
    if inner is None:
        outer_defs.append(c)
    else:
        nested_defs[outer].append(c)

# keep sorted deterministic
for k in nested_defs:
    nested_defs[k].sort()

for cls in outer_defs:
    pkg, simple = cls.rsplit(".", 1)
    d = os.path.join(GEN, *pkg.split("."))
    os.makedirs(d, exist_ok=True)
    lines = [f"package {pkg};", ""]
    lines.extend(gen_members(cls, 0, nested_defs))
    with open(os.path.join(d, simple + ".java"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
print("generated stubs in", GEN)
