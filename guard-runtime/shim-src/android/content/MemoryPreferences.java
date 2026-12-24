package android.content;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class MemoryPreferences implements SharedPreferences {
    private static final Map<String, Map<String, Object>> STORE = new ConcurrentHashMap<>();
    private final Map<String, Object> data = STORE.computeIfAbsent("default", k -> new ConcurrentHashMap<>());

    @Override public Editor edit() {
        return new Editor() {
            private final Map<String, Object> pending = new HashMap<>();
            private final Set<String> removed = new HashSet<>();
            private boolean cleared;
            @Override public Editor putInt(String k, int v) { pending.put(k, v); return this; }
            @Override public Editor putLong(String k, long v) { pending.put(k, v); return this; }
            @Override public Editor putFloat(String k, float v) { pending.put(k, v); return this; }
            @Override public Editor putBoolean(String k, boolean v) { pending.put(k, v); return this; }
            @Override public Editor putString(String k, String v) { pending.put(k, v); return this; }
            @Override public Editor putStringSet(String k, Set<String> v) { pending.put(k, v); return this; }
            @Override public Editor remove(String k) { removed.add(k); return this; }
            @Override public Editor clear() { cleared = true; return this; }
            @Override public boolean commit() {
                if (cleared) data.clear();
                for (String k : removed) data.remove(k);
                data.putAll(pending);
                return true;
            }
            @Override public void apply() { commit(); }
        };
    }
    @SuppressWarnings("unchecked")
    private <T> T get(String k, T def) {
        if (k == null && Boolean.getBoolean("sleetv.prefdebug")) new NullPointerException("null pref key get").printStackTrace(System.out);
        if (k == null) return def;
        Object v = data.get(k); return v == null ? def : (T) v;
    }
    @Override public int getInt(String k, int d) { return get(k, d); }
    @Override public long getLong(String k, long d) { return get(k, d); }
    @Override public float getFloat(String k, float d) { return get(k, d); }
    @Override public boolean getBoolean(String k, boolean d) { return get(k, d); }
    @Override public String getString(String k, String d) { return get(k, d); }
    @Override public Set<String> getStringSet(String k, Set<String> d) { return get(k, d); }
    @Override public Map<String, ?> getAll() { return new HashMap<>(data); }
    @Override public boolean contains(String k) {
        if (k == null && Boolean.getBoolean("sleetv.prefdebug")) new NullPointerException("null pref key contains").printStackTrace(System.out);
        if (k == null) return false;
        return data.containsKey(k);
    }
}
