package android.app;

import java.util.HashMap;

/** Minimal ActivityThread shim so InitOrigin.getActivity() finds one main Activity. */
public class ActivityThread {
    public HashMap<String, Object> mActivities = new HashMap<>();
    private static final ActivityThread INSTANCE = new ActivityThread();

    static {
        INSTANCE.mActivities.put("main", new ActivityClientRecord(new Activity()));
    }

    public static ActivityThread currentActivityThread() {
        return INSTANCE;
    }

    public static class ActivityClientRecord {
        public boolean paused = false;
        public boolean stopped = false;
        public Activity activity;

        public ActivityClientRecord(Activity activity) {
            this.activity = activity;
        }
    }
}
