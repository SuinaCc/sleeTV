package android.content;

import java.util.HashMap;
import java.util.Map;

public class ContentValues {
    private final Map<String, Object> map = new HashMap<>();
    public void put(String k, String v) { map.put(k, v); }
    public void put(String k, Integer v) { map.put(k, v); }
    public void put(String k, Long v) { map.put(k, v); }
    public void putNull(String k) { map.put(k, null); }
    public Object get(String k) { return map.get(k); }
    public void clear() { map.clear(); }
    public int size() { return map.size(); }
}
