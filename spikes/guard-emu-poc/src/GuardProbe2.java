import com.github.unidbg.AndroidEmulator;
import com.github.unidbg.linux.android.AndroidEmulatorBuilder;
import com.github.unidbg.linux.android.AndroidResolver;
import com.github.unidbg.linux.android.dvm.*;
import com.github.unidbg.memory.Memory;

import java.io.File;

/**
 * Step 2 PoC: after JNI_OnLoad registers the 8 DexNative natives inside Unicorn (ARM64),
 * invoke the simple String natives (decrypt / encrypt / native_ting_md5) and observe
 * whether the protector's native code runs to completion without an Android device.
 */
public class GuardProbe2 {
    public static void main(String[] args) throws Exception {
        File so = new File(args.length > 0 ? args[0] : "work/ftyguard_v8.so");
        AndroidEmulator emulator = AndroidEmulatorBuilder.for64Bit()
                .setProcessName("com.sleettv.spiderhost")
                .build();
        Memory memory = emulator.getMemory();
        memory.setLibraryResolver(new AndroidResolver(23));
        VM vm = emulator.createDalvikVM();
        final StringBuilder log = new StringBuilder();
        vm.setJni(new AbstractJni() {
            @Override
            public DvmObject<?> getObjectField(BaseVM vm, DvmObject<?> dvmObject, String signature) {
                log.append("getObjectField ").append(signature).append('\n');
                return super.getObjectField(vm, dvmObject, signature);
            }
        });
        vm.setVerbose(true);
        DalvikModule dm = vm.loadLibrary(so, false);
        dm.callJNI_OnLoad(emulator);

        DvmClass dexNative = vm.resolveClass("com/github/catvod/spider/DexNative");
        for (String[] call : new String[][]{
                {"decrypt(Ljava/lang/String;)Ljava/lang/String;", "hello"},
                {"encrypt(Ljava/lang/String;)Ljava/lang/String;", "hello"},
                {"native_ting_md5(Ljava/lang/String;)Ljava/lang/String;", "hello"},
        }) {
            try {
                DvmObject<?> ret = dexNative.callStaticJniMethodObject(emulator, call[0], new StringObject(vm, call[1]));
                System.out.println("[poc] " + call[0] + " -> " + ret);
            } catch (Throwable t) {
                System.out.println("[poc] " + call[0] + " FAILED: " + t);
                t.printStackTrace(System.out);
            }
        }
        System.out.println("---- jni log ----\n" + log);
        emulator.close();
    }
}
