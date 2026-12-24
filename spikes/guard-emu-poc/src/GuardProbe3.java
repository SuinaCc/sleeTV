import com.github.unidbg.AndroidEmulator;
import com.github.unidbg.linux.android.AndroidEmulatorBuilder;
import com.github.unidbg.linux.android.AndroidResolver;
import com.github.unidbg.linux.android.dvm.*;
import com.github.unidbg.memory.Memory;

import java.io.File;

/**
 * Step 3 PoC: call DexNative.getLoader(Object) under Unicorn ARM64 and observe every JNI
 * callback the native unpacker performs (what Android classes/methods it needs in order to
 * read and decrypt assets/ftyshinidie.guard).
 */
public class GuardProbe3 {
    public static void main(String[] args) throws Exception {
        File so = new File(args.length > 0 ? args[0] : "work/ftyguard_v8.so");
        AndroidEmulator emulator = AndroidEmulatorBuilder.for64Bit()
                .setProcessName("com.sleettv.spiderhost")
                .build();
        Memory memory = emulator.getMemory();
        memory.setLibraryResolver(new AndroidResolver(23));
        VM vm = emulator.createDalvikVM();
        vm.setJni(new AbstractJni() {
        });
        vm.setVerbose(true);
        DalvikModule dm = vm.loadLibrary(so, false);
        dm.callJNI_OnLoad(emulator);

        DvmClass dexNative = vm.resolveClass("com/github/catvod/spider/DexNative");
        DvmClass ctxClass = vm.resolveClass("android/content/Context");
        DvmObject<?> ctx = ctxClass.newObject(null);
        try {
            DvmObject<?> loader = dexNative.callStaticJniMethodObject(emulator, "getLoader(Ljava/lang/Object;)Ljava/lang/Object;", ctx);
            System.out.println("[poc] getLoader -> " + loader + " class=" + (loader == null ? "null" : loader.getObjectType()));
        } catch (Throwable t) {
            System.out.println("[poc] getLoader FAILED: " + t);
            t.printStackTrace(System.out);
        }
        emulator.close();
    }
}
