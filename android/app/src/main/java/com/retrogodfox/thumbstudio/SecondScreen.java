package com.retrogodfox.thumbstudio;

import android.app.ActivityOptions;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.SystemClock;
import android.view.Display;

/**
 * Dual-screen handhelds (Retroid Pocket Duo, AYN Thor, ...): the picture stays on this screen and the tool tabs
 * open as a second window (ToolsActivity) on the other screen. Both run the same web app and keep each other
 * in step through MainActivity.dualSend.
 */
class SecondScreen implements DisplayManager.DisplayListener {
    final MainActivity act;
    final DisplayManager dm;
    final SharedPreferences prefs;
    boolean want, started;
    long launchedAt;

    SecondScreen(MainActivity a) {
        act = a;
        dm = (DisplayManager) a.getSystemService(Context.DISPLAY_SERVICE);
        prefs = a.getSharedPreferences("rgf", Context.MODE_PRIVATE);
        want = prefs.getBoolean("dualTools", true);
        dm.registerDisplayListener(this, null);
    }

    @SuppressWarnings("deprecation")
    int myDisplay() {
        Display d = Build.VERSION.SDK_INT >= 30 ? act.getDisplay() : act.getWindowManager().getDefaultDisplay();
        return d == null ? Display.DEFAULT_DISPLAY : d.getDisplayId();
    }

    /** Another screen we can open the tools on, or null. Prefers screens Android marks for presentations. */
    Display target() {
        int me = myDisplay();
        for (Display d : dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION))
            if (d.getDisplayId() != me && d.getState() != Display.STATE_OFF) return d;
        for (Display d : dm.getDisplays())
            if (d.getDisplayId() != me && d.getState() != Display.STATE_OFF) return d;
        return null;
    }

    boolean available() { return target() != null; }

    boolean showing() { return MainActivity.tools != null && MainActivity.tools.visible; }

    void refresh() {
        Display t = started && want ? target() : null;
        MainActivity tools = MainActivity.tools;
        if (t == null) {
            if (tools != null) tools.finishAndRemoveTask();
            return;
        }
        if (tools != null) {
            if (tools.displayId() == t.getDisplayId()) return;
            tools.finishAndRemoveTask();
        }
        if (SystemClock.uptimeMillis() - launchedAt < 3000) return; // one is already on its way
        launchedAt = SystemClock.uptimeMillis();
        try {
            Intent i = new Intent(act, ToolsActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_MULTIPLE_TASK);
            ActivityOptions o = ActivityOptions.makeBasic().setLaunchDisplayId(t.getDisplayId());
            act.startActivity(i, o.toBundle());
        } catch (Exception e) {
            launchedAt = 0;
        }
    }

    void start() { started = true; refresh(); }
    void stop() { started = false; refresh(); }

    void setWanted(boolean on) {
        want = on;
        prefs.edit().putBoolean("dualTools", on).apply();
        if (on) launchedAt = 0;
        refresh();
    }

    void release() { dm.unregisterDisplayListener(this); started = false; refresh(); }

    @Override public void onDisplayAdded(int id) { refresh(); act.dualChanged(); }
    @Override public void onDisplayRemoved(int id) { refresh(); act.dualChanged(); }
    @Override public void onDisplayChanged(int id) { }
}
