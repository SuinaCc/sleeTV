package com.github.catvod.spider;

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
import com.github.unidbg.linux.android.dvm.array.IntArray;
import com.github.unidbg.memory.Memory;

import java.io.File;

/**
 * Guard native bridge: exposes the shell DexNative native methods (decrypt / encrypt / calcResult /
 * native_ting_md5 / noxSign) to the plain-JVM spider runtime. Internally runs the original
 * ftyguard_v8.so (AArch64) under unidbg (Unicorn) with no Android device / emulator UI.
 *
 * Installed as {@code InitOrigin.i} so that the obfuscated spider code's reflection
 * {@code InitOrigin.i.getDeclaredMethod("decrypt", String.class)} resolves here.
 */
public final class DexNativeBridge {
    private static final Object LOCK = new Object();
    private static AndroidEmulator emulator;
    private static VM vm;
    private static DvmClass dexNative;
    private static boolean ready;
    private static Throwable initError;

    private DexNativeBridge() {
    }

    private static void ensureInit() {
        if (ready) return;
        synchronized (LOCK) {
            if (ready) return;
            if (initError != null) throw new IllegalStateException("guard emulator failed earlier", initError);
            try {
                String soPath = System.getProperty("sleetv.guard.so", "work/ftyguard_v8.so");
                File so = new File(soPath);
                if (!so.isFile()) {
                    throw new IllegalStateException("guard native library not found: " + so.getAbsolutePath());
                }
                emulator = AndroidEmulatorBuilder.for64Bit()
                        .setProcessName("com.sleettv.spiderhost")
                        .build();
                Memory memory = emulator.getMemory();
                memory.setLibraryResolver(new AndroidResolver(23));
                vm = emulator.createDalvikVM();
                vm.setVerbose(Boolean.getBoolean("sleetv.guard.verbose"));
                vm.setJni(new AbstractJni() {
                    @Override
                    public DvmObject<?> getObjectField(BaseVM vm, DvmObject<?> obj, String signature) {
                        return super.getObjectField(vm, obj, signature);
                    }
                });
                DalvikModule dm = vm.loadLibrary(so, false);
                dm.callJNI_OnLoad(emulator);
                dexNative = vm.resolveClass("com/github/catvod/spider/DexNative");
                ready = true;
            } catch (Throwable t) {
                initError = t;
                throw new IllegalStateException("guard emulator init failed: " + t, t);
            }
        }
    }

    private static String callString(String sig, String arg) {
        synchronized (LOCK) {
            ensureInit();
            DvmObject<?> ret = dexNative.callStaticJniMethodObject(emulator, sig, new StringObject(vm, arg));
            if (ret == null) return null;
            Object v = ret.getValue();
            return v == null ? null : v.toString();
        }
    }

    /** Shell DexNative.decrypt(String) — used by merge.TM to decode site ext / config blobs. */
    public static String decrypt(String s) {
        return callString("decrypt(Ljava/lang/String;)Ljava/lang/String;", s);
    }

    /** Shell DexNative.encrypt(String). */
    public static String encrypt(String s) {
        return callString("encrypt(Ljava/lang/String;)Ljava/lang/String;", s);
    }

    /** Shell DexNative.native_ting_md5(String). */
    public static String native_ting_md5(String s) {
        return callString("native_ting_md5(Ljava/lang/String;)Ljava/lang/String;", s);
    }

    /** Shell DexNative.calcResult(int[]). */
    public static int[] calcResult(int[] in) {
        synchronized (LOCK) {
            ensureInit();
            IntArray arg = new IntArray(vm, in);
            DvmObject<?> ret = dexNative.callStaticJniMethodObject(emulator, "calcResult([I)[I", arg);
            return ret instanceof IntArray ? ((IntArray) ret).getValue() : null;
        }
    }

    /** Shell DexNative.noxSign(String,String,String). */
    public static String noxSign(String a, String b, String c) {
        synchronized (LOCK) {
            ensureInit();
            DvmObject<?> ret = dexNative.callStaticJniMethodObject(emulator,
                    "noxSign(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
                    new StringObject(vm, a), new StringObject(vm, b), new StringObject(vm, c));
            if (ret == null) return null;
            Object v = ret.getValue();
            return v == null ? null : v.toString();
        }
    }

    /** Exposed for diagnostics: force emulator initialization and report status. */
    public static String status() {
        synchronized (LOCK) {
            try {
                ensureInit();
                return "ready";
            } catch (Throwable t) {
                return "error: " + t;
            }
        }
    }
}
