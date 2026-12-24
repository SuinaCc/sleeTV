import com.github.unidbg.AndroidEmulator;
import com.github.unidbg.linux.android.AndroidEmulatorBuilder;
import com.github.unidbg.linux.android.AndroidResolver;
import com.github.unidbg.linux.android.dvm.*;
import com.github.unidbg.memory.Memory;

import java.io.File;

/** CLI: invoke shell DexNative natives (decrypt/encrypt/native_ting_md5) under unidbg. */
public class NativeCall {
    public static void main(String[] args) throws Exception {
        File so = new File("work/ftyguard_v8.so");
        AndroidEmulator emulator = AndroidEmulatorBuilder.for64Bit()
                .setProcessName("com.sleettv.spiderhost").build();
        Memory memory = emulator.getMemory();
        memory.setLibraryResolver(new AndroidResolver(23));
        VM vm = emulator.createDalvikVM();
        vm.setJni(new AbstractJni() {
            @Override public DvmObject<?> getObjectField(BaseVM vm, DvmObject<?> o, String sig) { return super.getObjectField(vm, o, sig); }
        });
        vm.setVerbose(false);
        DalvikModule dm = vm.loadLibrary(so, false);
        dm.callJNI_OnLoad(emulator);
        DvmClass dexNative = vm.resolveClass("com/github/catvod/spider/DexNative");
        String method = args.length > 0 ? args[0] : "decrypt";
        String arg = args.length > 1 ? args[1] : "hello";
        String sig;
        switch (method) {
            case "decrypt": sig = "decrypt(Ljava/lang/String;)Ljava/lang/String;"; break;
            case "encrypt": sig = "encrypt(Ljava/lang/String;)Ljava/lang/String;"; break;
            case "native_ting_md5": sig = "native_ting_md5(Ljava/lang/String;)Ljava/lang/String;"; break;
            default: throw new IllegalArgumentException("unknown " + method);
        }
        DvmObject<?> ret = dexNative.callStaticJniMethodObject(emulator, sig, new StringObject(vm, arg));
        System.out.println(method + " -> " + (ret == null ? "null" : ret.getValue()));
        emulator.close();
    }
}
