package com.retrogodfox.thumbstudio;

import android.app.Activity;
import android.app.Presentation;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.Display;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Dual-screen handhelds (Retroid Pocket Duo, AYN Thor, ...): the other screen shows a live, clean copy of the
 * thumbnail, plus the small sizes YouTube really uses, while the editor stays on this screen.
 */
class SecondScreen implements DisplayManager.DisplayListener {
    final Activity act;
    final DisplayManager dm;
    final Runnable onChange;
    Show pres;
    boolean want = true, started;
    Bitmap last;

    SecondScreen(Activity a, Runnable onChange) {
        act = a;
        this.onChange = onChange;
        dm = (DisplayManager) a.getSystemService(Context.DISPLAY_SERVICE);
        dm.registerDisplayListener(this, null);
    }

    @SuppressWarnings("deprecation")
    int myDisplay() {
        Display d = Build.VERSION.SDK_INT >= 30 ? act.getDisplay() : act.getWindowManager().getDefaultDisplay();
        return d == null ? Display.DEFAULT_DISPLAY : d.getDisplayId();
    }

    /** Another screen we can draw on, or null. Prefers screens Android marks for presentations. */
    Display target() {
        int me = myDisplay();
        for (Display d : dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION))
            if (d.getDisplayId() != me && d.getState() != Display.STATE_OFF) return d;
        for (Display d : dm.getDisplays())
            if (d.getDisplayId() != me && d.getState() != Display.STATE_OFF) return d;
        return null;
    }

    boolean available() { return target() != null; }

    void refresh() {
        Display t = started && want ? target() : null;
        if (pres != null && (t == null || pres.getDisplay().getDisplayId() != t.getDisplayId())) {
            try { pres.dismiss(); } catch (Exception ignored) {}
            pres = null;
        }
        if (pres == null && t != null) {
            try {
                pres = new Show(act, t);
                pres.show();
                if (last != null) pres.set(last);
            } catch (Exception e) {
                pres = null;
            }
        }
    }

    void start() { started = true; refresh(); }
    void stop() { started = false; refresh(); }
    void setWanted(boolean on) { want = on; refresh(); }
    boolean showing() { return pres != null; }

    /** A new picture of the thumbnail (JPEG, base64). Decoded off the UI thread. */
    void frame(String b64) {
        Bitmap b;
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            b = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (Throwable e) {
            return;
        }
        if (b == null) return;
        act.runOnUiThread(() -> { last = b; if (pres != null) pres.set(b); });
    }

    void release() { dm.unregisterDisplayListener(this); started = false; refresh(); }

    @Override public void onDisplayAdded(int id) { refresh(); onChange.run(); }
    @Override public void onDisplayRemoved(int id) { refresh(); onChange.run(); }
    @Override public void onDisplayChanged(int id) { refresh(); onChange.run(); }

    static class Show extends Presentation {
        ImageView big, mid, small;

        Show(Context c, Display d) { super(c, d); }

        @Override
        protected void onCreate(Bundle saved) {
            super.onCreate(saved);
            float dp = getContext().getResources().getDisplayMetrics().density;
            LinearLayout col = new LinearLayout(getContext());
            col.setOrientation(LinearLayout.VERTICAL);
            col.setBackgroundColor(Color.parseColor("#0f0f0f"));
            big = img();
            col.addView(big, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
            // The sizes people really see it at: the phone feed and the "Up next" list.
            LinearLayout row = new LinearLayout(getContext());
            row.setGravity(Gravity.CENTER);
            int p = (int) (8 * dp);
            row.setPadding(p, p, p, p);
            mid = img();
            small = img();
            row.addView(sized(mid, (int) (200 * dp), "Phone feed"));
            row.addView(sized(small, (int) (120 * dp), "Up next"));
            col.addView(row, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            setContentView(col);
        }

        ImageView img() {
            ImageView v = new ImageView(getContext());
            v.setScaleType(ImageView.ScaleType.FIT_CENTER);
            return v;
        }

        LinearLayout sized(ImageView v, int w, String label) {
            float dp = getContext().getResources().getDisplayMetrics().density;
            LinearLayout box = new LinearLayout(getContext());
            box.setOrientation(LinearLayout.VERTICAL);
            box.setGravity(Gravity.CENTER_HORIZONTAL);
            box.addView(v, new LinearLayout.LayoutParams(w, w * 9 / 16));
            TextView t = new TextView(getContext());
            t.setText(label);
            t.setTextColor(Color.parseColor("#aaaaaa"));
            t.setTextSize(12);
            t.setTypeface(Typeface.DEFAULT_BOLD);
            t.setGravity(Gravity.CENTER);
            box.addView(t);
            int m = (int) (14 * dp);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMargins(m, 0, m, 0);
            box.setLayoutParams(lp);
            return box;
        }

        void set(Bitmap b) {
            if (big == null) return;
            big.setImageBitmap(b);
            mid.setImageBitmap(b);
            small.setImageBitmap(b);
        }
    }
}
