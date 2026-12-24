import com.github.unidbg.AndroidEmulator;
import com.github.unidbg.linux.android.AndroidEmulatorBuilder;
import com.github.unidbg.linux.android.AndroidResolver;
import com.github.unidbg.linux.android.dvm.AbstractJni;
import com.github.unidbg.linux.android.dvm.DalvikModule;
import com.github.unidbg.linux.android.dvm.VM;
import com.github.unidbg.memory.Memory;

import java.io.File;

/**
 * Step 1 PoC: load libftyguard_v8.so inside unidbg (Unicorn ARM64 emulation, no Android emulator)
 * and execute JNI_OnLoad to see whether the protector initializes + registers its natives.
 */
public class GuardProbe {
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

        System.out.println("[poc] loading " + so.getAbsolutePath());
        DalvikModule dm = vm.loadLibrary(so, false);
        System.out.println("[poc] loaded module base=0x" + Long.toHexString(dm.getModule().base));
        dm.callJNI_OnLoad(emulator);
        System.out.println("[poc] JNI_OnLoad returned");
        System.out.println("[poc] resolved DexNative=" + vm.resolveClass("com/github/catvod/spider/DexNative"));
        emulator.close();
    }
}
