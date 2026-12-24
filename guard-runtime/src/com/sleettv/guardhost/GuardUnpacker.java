package com.sleettv.guardhost;

import com.github.unidbg.AndroidEmulator;
import com.github.unidbg.linux.android.AndroidEmulatorBuilder;
import com.github.unidbg.linux.android.AndroidResolver;
import com.github.unidbg.linux.android.dvm.AbstractJni;
import com.github.unidbg.linux.android.dvm.BaseVM;
import com.github.unidbg.linux.android.dvm.DalvikModule;
import com.github.unidbg.linux.android.dvm.DvmClass;
import com.github.unidbg.linux.android.dvm.DvmObject;
import com.github.unidbg.linux.android.dvm.StringObject;
import com.github.unidbg.linux.android.dvm.VM;
import com.github.unidbg.linux.android.dvm.VarArg;
import com.github.unidbg.linux.android.dvm.api.AssetManager;
import com.github.unidbg.linux.android.dvm.api.ClassLoader;
import com.github.unidbg.linux.android.dvm.array.ArrayObject;
import com.github.unidbg.linux.android.dvm.wrapper.DvmInteger;
import com.github.unidbg.memory.Memory;

import java.io.ByteArrayInputStream;
import java.io.Closeable;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * Lightweight Guard unpacker: runs the original AArch64 guard native library
 * (assets/ftyguard_v8.so) under unidbg/Unicorn, emulates the few JNI calls that
 * DexNative.getLoader(Context) makes, and lets it decrypt assets/ftyshinidie.guard
 * into a real classes.dex. No Android device, no emulator UI.
 */
public final class GuardUnpacker {
    private static final boolean DEBUG = Boolean.getBoolean("sleettv.guard.debug");

    private final File pluginZip;
    private final File workDir;
    private final File cacheDir;
    private final File codeCacheDir;
    private final File assetDir;

    private AndroidEmulator emulator;
    private VM vm;

    private GuardUnpacker(File pluginZip, File workDir) {
        this.pluginZip = pluginZip;
        this.workDir = workDir;
        this.cacheDir = new File(workDir, "guard-cache");
        this.codeCacheDir = new File(workDir, "guard-code-cache");
        this.assetDir = new File(workDir, "guard-assets");
    }

    /**
     * Unpacks the plugin's encrypted dex.
     *
     * @return the extracted {@code classes.dex} file (inside {@code workDir})
     */
    public static File unpack(File pluginZip, File workDir) throws Exception {
        GuardUnpacker u = new GuardUnpacker(pluginZip, workDir);
        return u.run();
    }

    private static void log(String s) {
        if (DEBUG) System.out.println("[unpack] " + s);
    }

    private File run() throws Exception {
        long t0 = System.currentTimeMillis();
        cacheDir.mkdirs();
        codeCacheDir.mkdirs();
        assetDir.mkdirs();

        // 1) extract the guard native library next to the work dir
        File so = extractAsset("assets/ftyguard_v8.so", new File(workDir, "ftyguard_v8.so"));
        if (so == null) {
            // some guard zips keep the .so at the zip root
            so = extractAsset("ftyguard_v8.so", new File(workDir, "ftyguard_v8.so"));
        }
        if (so == null) throw new IllegalStateException("plugin has no ftyguard_v8.so");

        emulator = AndroidEmulatorBuilder.for64Bit().setProcessName("com.sleettv.spiderhost").build();
        Memory memory = emulator.getMemory();
        memory.setLibraryResolver(new AndroidResolver(23));
        vm = emulator.createDalvikVM();
        vm.setJni(new Jni());
        vm.setVerbose(Boolean.getBoolean("sleettv.guard.verbose"));
        DalvikModule dm = vm.loadLibrary(so, false);
        dm.callJNI_OnLoad(emulator);

        DvmClass dexNative = vm.resolveClass("com/github/catvod/spider/DexNative");
        DvmClass ctxClass = vm.resolveClass("android/content/Context");
        DvmObject<?> ctx = ctxClass.newObject(new Object());
        try {
            DvmObject<?> loader = dexNative.callStaticJniMethodObject(emulator,
                    "getLoader(Ljava/lang/Object;)Ljava/lang/Object;", ctx);
            log("getLoader -> " + loader + " class=" + (loader == null ? "null" : loader.getObjectType().getName()));
        } catch (Throwable t) {
            throw new IllegalStateException("guard getLoader failed: " + t, t);
        }

        // 2) the shell drops the decrypted dex into codeCacheDir/sharedb/config.jar
        File dex = findAndExtractDex();
        emulator.close();
        emulator = null;
        log("unpacked dex " + dex.length() + " bytes in " + (System.currentTimeMillis() - t0) + " ms");
        return dex;
    }

    private File extractAsset(String entryName, File out) throws IOException {
        try (ZipFile zf = new ZipFile(pluginZip)) {
            ZipEntry e = zf.getEntry(entryName);
            if (e == null) return null;
            // The native library is mapped by the emulator; never overwrite an already extracted
            // file (Windows refuses to open mmapped files for writing).
            if (out.isFile() && out.length() > 0) return out;
            out.getParentFile().mkdirs();
            try (InputStream in = zf.getInputStream(e); OutputStream os = new FileOutputStream(out)) {
                in.transferTo(os);
            }
            log("extract " + entryName + " -> " + out.length() + " bytes");
            return out;
        }
    }

    private File findAndExtractDex() throws IOException {
        List<File> candidates = new ArrayList<>();
        collectFiles(codeCacheDir, candidates);
        for (File f : candidates) {
            if (!f.getName().equals("config.jar") && !f.getName().endsWith(".jar") && !f.getName().endsWith(".dex")) continue;
            log("candidate " + f);
            File dex = extractDexFrom(f);
            if (dex != null) return dex;
        }
        throw new IllegalStateException("guard unpack produced no dex (code cache: " + candidates + ")");
    }

    private static void collectFiles(File dir, List<File> out) {
        File[] fs = dir.listFiles();
        if (fs == null) return;
        for (File f : fs) {
            if (f.isDirectory()) collectFiles(f, out);
            else out.add(f);
        }
    }

    private File extractDexFrom(File f) throws IOException {
        if (f.getName().endsWith(".dex")) return f;
        try (ZipFile zf = new ZipFile(f)) {
            ZipEntry e = zf.getEntry("classes.dex");
            if (e == null) {
                Enumeration<? extends ZipEntry> en = zf.entries();
                while (en.hasMoreElements()) {
                    ZipEntry x = en.nextElement();
                    if (x.getName().endsWith(".dex")) {
                        e = x;
                        break;
                    }
                }
            }
            if (e == null) return null;
            File out = new File(workDir, "classes.dex");
            try (InputStream in = zf.getInputStream(e); OutputStream os = new FileOutputStream(out)) {
                in.transferTo(os);
            }
            byte[] head = new byte[8];
            try (FileInputStream fis = new FileInputStream(out)) {
                if (fis.read(head) < 8) return null;
            }
            // "dex\n035\0" magic
            if (head[0] != 'd' || head[1] != 'e' || head[2] != 'x') return null;
            return out;
        } catch (IOException e) {
            return null;
        }
    }

    private DvmObject<?> fileObj(File f) {
        return vm.resolveClass("java/io/File").newObject(f);
    }

    private String strArg(VarArg vaList, int i) {
        DvmObject<?> o = vaList.getObjectArg(i);
        return o == null ? null : String.valueOf(o.getValue());
    }

    private static class FakeObject extends DvmObject<Object> {
        FakeObject(DvmClass cls, Object v) {
            super(cls, v);
        }
    }

    private class Jni extends AbstractJni {
        @Override
        public DvmObject<?> callObjectMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            if (DEBUG) log("callObject " + (obj == null ? "null" : obj.getObjectType().getName()) + " -> " + sig);
            try {
                switch (sig) {
                    case "android/content/Context->getCodeCacheDir()Ljava/io/File;":
                    case "android/app/Application->getCodeCacheDir()Ljava/io/File;":
                        codeCacheDir.mkdirs();
                        return fileObj(codeCacheDir);
                    case "android/content/Context->getCacheDir()Ljava/io/File;":
                    case "android/app/Application->getCacheDir()Ljava/io/File;":
                        cacheDir.mkdirs();
                        return fileObj(cacheDir);
                    case "android/content/Context->getFilesDir()Ljava/io/File;":
                    case "android/app/Application->getFilesDir()Ljava/io/File;":
                        return fileObj(cacheDir);
                    case "android/content/Context->getApplicationContext()Landroid/content/Context;":
                    case "android/app/Application->getApplicationContext()Landroid/content/Context;":
                        return obj;
                    case "android/content/Context->getClassLoader()Ljava/lang/ClassLoader;":
                    case "android/app/Application->getClassLoader()Ljava/lang/ClassLoader;":
                        return new ClassLoader((VM) vm, "dalvik/system/PathClassLoader");
                    case "android/content/Context->getAssets()Landroid/content/res/AssetManager;":
                    case "android/app/Application->getAssets()Landroid/content/res/AssetManager;":
                        return new AssetManager((VM) vm, "assets");
                    case "java/io/File->getAbsolutePath()Ljava/lang/String;": {
                        File f = (File) obj.getValue();
                        return new StringObject(vm, f.getAbsolutePath());
                    }
                    case "java/io/File->getPath()Ljava/lang/String;": {
                        File f = (File) obj.getValue();
                        return new StringObject(vm, f.getPath());
                    }
                    case "java/io/File->getName()Ljava/lang/String;": {
                        File f = (File) obj.getValue();
                        return new StringObject(vm, f.getName());
                    }
                    case "java/io/File->getParent()Ljava/lang/String;": {
                        File f = (File) obj.getValue();
                        return f.getParent() == null ? null : new StringObject(vm, f.getParent());
                    }
                    case "java/io/File->getParentFile()Ljava/io/File;": {
                        File f = (File) obj.getValue();
                        return f.getParentFile() == null ? null : fileObj(f.getParentFile());
                    }
                    case "dalvik/system/PathClassLoader->getResourceAsStream(Ljava/lang/String;)Ljava/io/InputStream;":
                    case "java/lang/ClassLoader->getResourceAsStream(Ljava/lang/String;)Ljava/io/InputStream;": {
                        String name = strArg(vaList, 0);
                        log("getResourceAsStream(" + name + ")");
                        try (ZipFile zf = new ZipFile(pluginZip)) {
                            ZipEntry e = zf.getEntry(name);
                            if (e == null) {
                                log("  resource NOT FOUND in plugin zip");
                                return null;
                            }
                            byte[] data;
                            try (InputStream in = zf.getInputStream(e)) {
                                data = in.readAllBytes();
                            }
                            File out = new File(assetDir, new File(name).getName());
                            out.getParentFile().mkdirs();
                            try (OutputStream os = new FileOutputStream(out)) {
                                os.write(data);
                            }
                            log("  resource " + name + " -> " + data.length + " bytes");
                            return new FakeObject((DvmClass) vm.resolveClass("java/io/InputStream"), new ByteArrayInputStream(data));
                        }
                    }
                    case "java/io/File->toString()Ljava/lang/String;": {
                        File f = (File) obj.getValue();
                        return new StringObject(vm, f.toString());
                    }
                    case "java/io/File->listFiles()[Ljava/io/File;": {
                        File f = (File) obj.getValue();
                        File[] list = f.listFiles();
                        if (list == null) return null;
                        DvmObject<?>[] arr = new DvmObject<?>[list.length];
                        for (int i = 0; i < list.length; i++) arr[i] = fileObj(list[i]);
                        return new ArrayObject(arr);
                    }
                    case "java/io/InputStream->read([B)I": {
                        byte[] buf = (byte[]) vaList.getObjectArg(0).getValue();
                        int n = ((InputStream) obj.getValue()).read(buf);
                        return DvmInteger.valueOf(vm, n);
                    }
                    case "java/io/InputStream->read([BII)I": {
                        byte[] buf = (byte[]) vaList.getObjectArg(0).getValue();
                        int off = vaList.getIntArg(1);
                        int len = vaList.getIntArg(2);
                        int n = ((InputStream) obj.getValue()).read(buf, off, len);
                        return DvmInteger.valueOf(vm, n);
                    }
                    default:
                        break;
                }
            } catch (Exception e) {
                throw new RuntimeException("shim callObject " + sig, e);
            }
            return super.callObjectMethod(vm, obj, sig, vaList);
        }

        @Override
        public boolean callBooleanMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            switch (sig) {
                case "java/io/File->exists()Z":
                    return ((File) obj.getValue()).exists();
                case "java/io/File->mkdirs()Z":
                    return ((File) obj.getValue()).mkdirs();
                case "java/io/File->mkdir()Z":
                    return ((File) obj.getValue()).mkdir();
                case "java/io/File->setReadOnly()Z":
                    return ((File) obj.getValue()).setReadOnly();
                case "java/io/File->delete()Z":
                    return ((File) obj.getValue()).delete();
                case "java/io/File->isDirectory()Z":
                    return ((File) obj.getValue()).isDirectory();
                case "java/io/File->isFile()Z":
                    return ((File) obj.getValue()).isFile();
                default:
                    return super.callBooleanMethod(vm, obj, sig, vaList);
            }
        }

        @Override
        public int callIntMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            switch (sig) {
                case "java/io/InputStream->read()I":
                    try {
                        return ((InputStream) obj.getValue()).read();
                    } catch (IOException e) {
                        throw new RuntimeException(e);
                    }
                case "java/io/InputStream->available()I":
                    try {
                        return ((InputStream) obj.getValue()).available();
                    } catch (IOException e) {
                        throw new RuntimeException(e);
                    }
                default:
                    return super.callIntMethod(vm, obj, sig, vaList);
            }
        }

        @Override
        public long callLongMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            switch (sig) {
                case "java/io/File->lastModified()J":
                    return ((File) obj.getValue()).lastModified();
                case "java/io/File->length()J":
                    return ((File) obj.getValue()).length();
                default:
                    return super.callLongMethod(vm, obj, sig, vaList);
            }
        }

        @Override
        public void callVoidMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            try {
                switch (sig) {
                    case "java/io/OutputStream->write([BII)V": {
                        byte[] buf = (byte[]) vaList.getObjectArg(0).getValue();
                        int off = vaList.getIntArg(1);
                        int len = vaList.getIntArg(2);
                        ((OutputStream) obj.getValue()).write(buf, off, len);
                        return;
                    }
                    case "java/io/OutputStream->write([B)V": {
                        byte[] buf = (byte[]) vaList.getObjectArg(0).getValue();
                        ((OutputStream) obj.getValue()).write(buf);
                        return;
                    }
                    case "java/io/OutputStream->flush()V": {
                        ((OutputStream) obj.getValue()).flush();
                        return;
                    }
                    case "java/io/InputStream->close()V":
                    case "java/io/OutputStream->close()V": {
                        ((Closeable) obj.getValue()).close();
                        return;
                    }
                    default:
                        break;
                }
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
            super.callVoidMethod(vm, obj, sig, vaList);
        }

        @Override
        public DvmObject<?> newObject(BaseVM vm, DvmClass dvmClass, String sig, VarArg vaList) {
            if (DEBUG) log("newObject " + dvmClass.getName() + " -> " + sig);
            try {
                switch (sig) {
                    case "java/io/File-><init>(Ljava/lang/String;)V": {
                        String p = strArg(vaList, 0);
                        return fileObj(new File(p));
                    }
                    case "java/io/File-><init>(Ljava/io/File;Ljava/lang/String;)V": {
                        File dir = (File) vaList.getObjectArg(0).getValue();
                        String name = strArg(vaList, 1);
                        return fileObj(new File(dir, name));
                    }
                    case "java/io/FileInputStream-><init>(Ljava/lang/String;)V": {
                        String p = strArg(vaList, 0);
                        return new FakeObject(vm.resolveClass("java/io/InputStream"), new FileInputStream(p));
                    }
                    case "java/io/FileInputStream-><init>(Ljava/io/File;)V": {
                        File f = (File) vaList.getObjectArg(0).getValue();
                        return new FakeObject(vm.resolveClass("java/io/InputStream"), new FileInputStream(f));
                    }
                    case "java/io/FileOutputStream-><init>(Ljava/lang/String;)V": {
                        String p = strArg(vaList, 0);
                        File pf = new File(p);
                        if (pf.getParentFile() != null) pf.getParentFile().mkdirs();
                        return new FakeObject(vm.resolveClass("java/io/OutputStream"), new FileOutputStream(pf));
                    }
                    case "java/io/FileOutputStream-><init>(Ljava/io/File;)V": {
                        File f = (File) vaList.getObjectArg(0).getValue();
                        if (f.getParentFile() != null) f.getParentFile().mkdirs();
                        return new FakeObject(vm.resolveClass("java/io/OutputStream"), new FileOutputStream(f));
                    }
                    case "java/io/FileOutputStream-><init>(Ljava/io/File;Z)V": {
                        File f = (File) vaList.getObjectArg(0).getValue();
                        boolean append = vaList.getIntArg(1) != 0;
                        if (f.getParentFile() != null) f.getParentFile().mkdirs();
                        return new FakeObject(vm.resolveClass("java/io/OutputStream"), new FileOutputStream(f, append));
                    }
                    case "dalvik/system/DexClassLoader-><init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/ClassLoader;)V": {
                        // The shell only needs to know that its loader was "created"; the decrypted
                        // dex is extracted from codeCacheDir by the caller, so a plain marker object is enough.
                        return new FakeObject(dvmClass, new Object());
                    }
                    case "java/lang/String-><init>([B)V":
                    case "java/lang/String-><init>([BLjava/lang/String;)V":
                    case "java/io/ByteArrayInputStream-><init>([B)V":
                        return super.newObject(vm, dvmClass, sig, vaList);
                    default:
                        break;
                }
            } catch (Exception e) {
                throw new RuntimeException("shim newObject " + sig, e);
            }
            return super.newObject(vm, dvmClass, sig, vaList);
        }

        @Override
        public DvmObject<?> callStaticObjectMethod(BaseVM vm, DvmClass dvmClass, String sig, VarArg vaList) {
            if ("com/github/catvod/spider/Init->classLoader()Ljava/lang/ClassLoader;".equals(sig)) {
                return new ClassLoader((VM) vm, "PathClassLoader");
            }
            return super.callStaticObjectMethod(vm, dvmClass, sig, vaList);
        }
    }
}
