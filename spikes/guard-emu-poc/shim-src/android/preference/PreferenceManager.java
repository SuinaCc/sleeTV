package android.preference;

import android.content.Context;
import android.content.MemoryPreferences;
import android.content.SharedPreferences;

/** Minimal PreferenceManager shim backed by MemoryPreferences. */
public class PreferenceManager {
    private static final MemoryPreferences DEFAULT = new MemoryPreferences();
    public PreferenceManager() {}
    public static SharedPreferences getDefaultSharedPreferences(Context context) {
        return DEFAULT;
    }
}
