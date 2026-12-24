import com.github.unidbg.AndroidEmulator;
import com.github.unidbg.linux.android.AndroidEmulatorBuilder;
import com.github.unidbg.linux.android.AndroidResolver;
import com.github.unidbg.linux.android.dvm.*;
import com.github.unidbg.linux.android.dvm.api.AssetManager;
import com.github.unidbg.linux.android.dvm.array.ArrayObject;
import com.github.unidbg.linux.android.dvm.wrapper.DvmInteger;
import com.github.unidbg.linux.android.dvm.api.ClassLoader;
import com.github.unidbg.memory.Memory;

import java.io.*;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

/**
 * Step 4 PoC: emulate the Guard unpacker (DexNative.getLoader) under Unicorn ARM64 with
 * hand-written JNI shims for the handful of Android/Java APIs it touches.
 *
 * Goal: let the native protector decrypt assets/ftyshinidie.guard and dump the real dex.
 */
public class GuardUnpack {
    static final boolean TRACE = Boolean.getBoolean("poc.trace");

    static class FakeContext extends DvmObject<Object> {
        FakeContext(DvmClass cls, Object v) { super(cls, v); }
    }

    static class FileObj extends DvmObject<File> {
        FileObj(DvmClass cls, File f) { super(cls, f); }
    }

    static class StreamObj extends DvmObject<Object> {
        StreamObj(DvmClass cls, Object s) { super(cls, s); }
    }

    static class LoaderObj extends DvmObject<Object> {
        final List<String> paths = new ArrayList<>();
        LoaderObj(DvmClass cls, Object v) { super(cls, v); }
    }

    static final File WORK = new File("work");
    static final File CACHE = new File(WORK, "guard-cache");
    static final File CODE_CACHE = new File(WORK, "guard-code-cache");

    static VM vm;
    static AndroidEmulator emulator;

    static DvmObject<?> fileObj(File f) {
        return vm.resolveClass("java/io/File").newObject(f);
    }

    static String strArg(VarArg vaList, int i) {
        DvmObject<?> o = vaList.getObjectArg(i);
        return o == null ? null : String.valueOf(o.getValue());
    }

    static void trace(String s) {
        if (TRACE) System.out.println("[jni] " + s);
    }

    static class Jni extends AbstractJni {
        @Override
        public DvmObject<?> callObjectMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            trace("callObject " + (obj == null ? "null" : obj.getObjectType().getName()) + " -> " + sig);
            try {
                switch (sig) {
                    case "android/content/Context->getCodeCacheDir()Ljava/io/File;":
                    case "android/app/Application->getCodeCacheDir()Ljava/io/File;":
                        CODE_CACHE.mkdirs();
                        return fileObj(CODE_CACHE);
                    case "android/content/Context->getCacheDir()Ljava/io/File;":
                    case "android/app/Application->getCacheDir()Ljava/io/File;":
                        CACHE.mkdirs();
                        return fileObj(CACHE);
                    case "android/content/Context->getFilesDir()Ljava/io/File;":
                    case "android/app/Application->getFilesDir()Ljava/io/File;":
                        return fileObj(CACHE);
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
                        System.out.println("[poc] getResourceAsStream(" + name + ")");
                        java.util.zip.ZipFile zf = new java.util.zip.ZipFile("work/spider.bin");
                        try {
                            java.util.zip.ZipEntry e = zf.getEntry(name);
                            if (e == null) {
                                System.out.println("[poc]   resource NOT FOUND in spider.bin");
                                return null;
                            }
                            byte[] data = zf.getInputStream(e).readAllBytes();
                            File out = new File(WORK, "guard-assets/" + new File(name).getName());
                            out.getParentFile().mkdirs();
                            Files.write(out.toPath(), data);
                            System.out.println("[poc]   resource " + name + " -> " + data.length + " bytes (saved " + out + ")");
                            return new StreamObj((DvmClass) vm.resolveClass("java/io/InputStream"), new ByteArrayInputStream(data));
                        } finally {
                            zf.close();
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
            trace("callBoolean " + (obj == null ? "null" : obj.getObjectType().getName()) + " -> " + sig);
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
            trace("callInt " + (obj == null ? "null" : obj.getObjectType().getName()) + " -> " + sig);
            switch (sig) {
                case "java/io/InputStream->read()I":
                    try { return ((InputStream) obj.getValue()).read(); } catch (IOException e) { throw new RuntimeException(e); }
                case "java/io/InputStream->available()I":
                    try { return ((InputStream) obj.getValue()).available(); } catch (IOException e) { throw new RuntimeException(e); }
                default:
                    return super.callIntMethod(vm, obj, sig, vaList);
            }
        }

        @Override
        public long callLongMethod(BaseVM vm, DvmObject<?> obj, String sig, VarArg vaList) {
            trace("callLong " + (obj == null ? "null" : obj.getObjectType().getName()) + " -> " + sig);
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
            trace("callVoid " + (obj == null ? "null" : obj.getObjectType().getName()) + " -> " + sig);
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
            trace("newObject " + dvmClass.getName() + " -> " + sig);
            try {
                switch (sig) {
                    case "java/io/File-><init>(Ljava/lang/String;)V": {
                        String p = strArg(vaList, 0);
                        System.out.println("[poc] new File(" + p + ")");
                        return fileObj(new File(p));
                    }
                    case "java/io/File-><init>(Ljava/io/File;Ljava/lang/String;)V": {
                        File dir = (File) vaList.getObjectArg(0).getValue();
                        String name = strArg(vaList, 1);
                        File f = new File(dir, name);
                        System.out.println("[poc] new File(" + f.getPath() + ")");
                        return fileObj(f);
                    }
                    case "java/io/FileInputStream-><init>(Ljava/lang/String;)V": {
                        String p = strArg(vaList, 0);
                        System.out.println("[poc] new FileInputStream(" + p + ")");
                        return new StreamObj(vm.resolveClass("java/io/InputStream"), new FileInputStream(p));
                    }
                    case "java/io/FileInputStream-><init>(Ljava/io/File;)V": {
                        File f = (File) vaList.getObjectArg(0).getValue();
                        System.out.println("[poc] new FileInputStream(" + f + ")");
                        return new StreamObj(vm.resolveClass("java/io/InputStream"), new FileInputStream(f));
                    }
                    case "java/io/FileOutputStream-><init>(Ljava/lang/String;)V": {
                        String p = strArg(vaList, 0);
                        System.out.println("[poc] new FileOutputStream(" + p + ")");
                        File pf = new File(p);
                        if (pf.getParentFile() != null) pf.getParentFile().mkdirs();
                        return new StreamObj(vm.resolveClass("java/io/OutputStream"), new FileOutputStream(pf));
                    }
                    case "java/io/FileOutputStream-><init>(Ljava/io/File;)V": {
                        File f = (File) vaList.getObjectArg(0).getValue();
                        System.out.println("[poc] new FileOutputStream(" + f + ")");
                        if (f.getParentFile() != null) f.getParentFile().mkdirs();
                        return new StreamObj(vm.resolveClass("java/io/OutputStream"), new FileOutputStream(f));
                    }
                    case "java/io/FileOutputStream-><init>(Ljava/io/File;Z)V": {
                        File f = (File) vaList.getObjectArg(0).getValue();
                        boolean append = vaList.getIntArg(1) != 0;
                        if (f.getParentFile() != null) f.getParentFile().mkdirs();
                        return new StreamObj(vm.resolveClass("java/io/OutputStream"), new FileOutputStream(f, append));
                    }
                    case "dalvik/system/DexClassLoader-><init>(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Ljava/lang/ClassLoader;)V": {
                        String dexPath = strArg(vaList, 0);
                        String optDir = strArg(vaList, 1);
                        String libPath = strArg(vaList, 2);
                        System.out.println("[poc] new DexClassLoader(dexPath=" + dexPath + ", opt=" + optDir + ", lib=" + libPath + ")");
                        LoaderObj l = new LoaderObj(dvmClass, new Object());
                        if (dexPath != null) l.paths.add(dexPath);
                        return l;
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
            trace("callStaticObject " + dvmClass.getName() + " -> " + sig);
            if ("com/github/catvod/spider/Init->classLoader()Ljava/lang/ClassLoader;".equals(sig)) {
                return new ClassLoader((VM) vm, "PathClassLoader");
            }
            return super.callStaticObjectMethod(vm, dvmClass, sig, vaList);
        }
    }

    public static void main(String[] args) throws Exception {
        long t0 = System.currentTimeMillis();
        CACHE.mkdirs();
        CODE_CACHE.mkdirs();
        File so = new File("work/ftyguard_v8.so");
        emulator = AndroidEmulatorBuilder.for64Bit().setProcessName("com.sleettv.spiderhost").build();
        Memory memory = emulator.getMemory();
        memory.setLibraryResolver(new AndroidResolver(23));
        vm = emulator.createDalvikVM();
        vm.setJni(new Jni());
        vm.setVerbose(Boolean.getBoolean("poc.verbose"));
        DalvikModule dm = vm.loadLibrary(so, false);
        dm.callJNI_OnLoad(emulator);

        DvmClass dexNative = vm.resolveClass("com/github/catvod/spider/DexNative");
        DvmClass ctxClass = vm.resolveClass("android/content/Context");
        DvmObject<?> ctx = ctxClass.newObject(new Object());
        try {
            DvmObject<?> loader = dexNative.callStaticJniMethodObject(emulator, "getLoader(Ljava/lang/Object;)Ljava/lang/Object;", ctx);
            System.out.println("[poc] getLoader -> " + loader + " class=" + (loader == null ? "null" : loader.getObjectType().getName()));
        } catch (Throwable t) {
            System.out.println("[poc] getLoader FAILED: " + t);
            t.printStackTrace(System.out);
        }
        System.out.println("[poc] code-cache files:");
        File[] files = CODE_CACHE.listFiles();
        if (files != null) for (File f : files) System.out.println("   " + f.getName() + " " + f.length());
        emulator.close();
        System.out.println("[poc] total_ms=" + (System.currentTimeMillis() - t0));
    }
}
