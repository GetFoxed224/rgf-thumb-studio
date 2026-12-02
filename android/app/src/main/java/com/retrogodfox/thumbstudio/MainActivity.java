package com.retrogodfox.thumbstudio;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * RGF Thumb Studio for Android: the same web app, packed inside the APK and shown full screen.
 * Pictures stay on the phone. The only download is the optional cut-out tool, the first time it is used.
 */
public class MainActivity extends Activity {
    // A private https address that never leaves the phone: requests to it are answered from the APK.
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/www/index.html";
    static final int PICK = 41;

    WebView web;
    ValueCallback<Uri[]> pickCb;
    Uri sharedIn;
    boolean pageReady;
    static SamNative sam;               // shared by both screens' windows: the model loads once
    volatile Map<String, Object[]> samOut;
    SecondScreen second;                // main window only
    boolean visible;
    // The picture window and, on dual-screen handhelds, the tools window on the other screen.
    static MainActivity main, tools;

    boolean isTools() { return false; }

    @SuppressWarnings("deprecation")
    int displayId() {
        android.view.Display d = Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
        return d == null ? 0 : d.getDisplayId();
    }

    /** Tells the picture window whether the tools window is up, so it can switch its layout. */
    static void tellMain(boolean on) {
        MainActivity m = main;
        if (m != null) m.js("window.rgfDual && rgfDual(" + on + ")");
    }

    void dualChanged() { js("window.rgf2nd && rgf2nd()"); }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#14121a"));
        setContentView(web);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100); // keep the layout as designed even with large system font
        s.setSupportZoom(false);

        // Hold-to-cut-out must not open the text/copy menu.
        web.setOnLongClickListener(v -> true);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);

        web.addJavascriptInterface(new Bridge(), "RGFAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath() == null ? "/" : u.getPath();
                try {
                    if (p.startsWith("/sam/")) {
                        Map<String, Object[]> o = samOut;
                        String name = p.substring(p.lastIndexOf('/') + 1);
                        if (o == null || !o.containsKey(name)) return notFound();
                        return ok("application/octet-stream", new java.io.ByteArrayInputStream((byte[]) o.get(name)[1]));
                    }
                    if (p.startsWith("/shared") && sharedIn != null) {
                        String mime = getContentResolver().getType(sharedIn);
                        return ok(mime == null ? "image/jpeg" : mime, getContentResolver().openInputStream(sharedIn));
                    }
                    if (p.equals("/") || p.equals("/www") || p.equals("/www/")) p = "/www/index.html";
                    if (!p.startsWith("/www/") || p.contains("..")) return notFound();
                    String asset = p.substring(1);
                    return ok(mimeOf(asset), getAssets().open(asset));
                } catch (Exception e) {
                    return notFound();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                // Links to other sites open in the browser, not inside the app.
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                sendShared();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (pickCb != null) pickCb.onReceiveValue(null);
                pickCb = cb;
                try {
                    Intent i = params.createIntent();
                    String[] types = params.getAcceptTypes();
                    String t = types != null && types.length > 0 && types[0] != null && !types[0].isEmpty() ? types[0] : "*/*";
                    // The web app asks for e.g. "image/*" or ".json"; Android wants a mime type.
                    // Only pictures are filtered: many devices don't label .json (backups) or font files
                    // correctly, and the picker then hides them all. The web app checks what you pick.
                    if (t.contains(",")) t = t.split(",")[0].trim();
                    if (!t.startsWith("image/")) t = "*/*";
                    i.setType(t);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(i, PICK);
                } catch (Exception e) {
                    pickCb = null;
                    return false;
                }
                return true;
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }

        if (isTools()) tools = this;
        else { main = this; second = new SecondScreen(this); }

        if (!isTools()) takeShared(getIntent());
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(isTools() ? START + "?role=tools" : START);
    }

    // Back: close the open window inside the app first; otherwise leave the app (it keeps your work).
    void goBack() {
        web.evaluateJavascript("(window.rgfBack ? window.rgfBack() : false)", r -> {
            if ("true".equals(r)) return;
            // Back on the tools screen hands that screen back; the 🖥 button brings the tools again.
            if (isTools() && main != null && main.second != null) { main.second.setWanted(false); main.dualChanged(); }
            else moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { goBack(); }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeShared(intent);
        sendShared();
    }

    void takeShared(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
        Uri u;
        if (Build.VERSION.SDK_INT >= 33) u = i.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class);
        else u = i.getParcelableExtra(Intent.EXTRA_STREAM);
        if (u != null) sharedIn = u;
    }

    void sendShared() {
        if (!pageReady || sharedIn == null) return;
        web.evaluateJavascript("window.rgfShared && window.rgfShared('/shared?t=" + System.currentTimeMillis() + "')", null);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != PICK || pickCb == null) return;
        Uri[] r = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                r = new Uri[data.getClipData().getItemCount()];
                for (int k = 0; k < r.length; k++) r[k] = data.getClipData().getItemAt(k).getUri();
            } else if (data.getData() != null) r = new Uri[]{data.getData()};
        }
        pickCb.onReceiveValue(r);
        pickCb = null;
    }

    void js(String code) { runOnUiThread(() -> web.evaluateJavascript(code, null)); }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onStart() {
        super.onStart();
        visible = true;
        if (second != null) second.start();
        if (isTools()) { tellMain(true); if (main != null) main.dualChanged(); }
    }

    // Leaving the app hands the other screen back, so it never sits over another app.
    @Override
    protected void onStop() {
        super.onStop();
        visible = false;
        if (second != null) second.stop();
        if (isTools()) { tellMain(false); if (main != null) main.dualChanged(); }
    }

    @Override
    protected void onDestroy() {
        if (second != null) second.release();
        if (tools == this) { tools = null; tellMain(false); if (main != null) main.dualChanged(); }
        if (main == this) main = null;
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        if (second != null) { second.refresh(); dualChanged(); }
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html"); MIME.put("js", "text/javascript"); MIME.put("css", "text/css");
        MIME.put("png", "image/png"); MIME.put("svg", "image/svg+xml"); MIME.put("json", "application/json");
        MIME.put("webmanifest", "application/manifest+json"); MIME.put("ico", "image/x-icon");
    }

    static String mimeOf(String path) {
        int d = path.lastIndexOf('.');
        String m = d < 0 ? null : MIME.get(path.substring(d + 1).toLowerCase());
        return m == null ? "application/octet-stream" : m;
    }

    static WebResourceResponse ok(String mime, InputStream in) {
        WebResourceResponse r = new WebResourceResponse(mime, mime.startsWith("text/") ? "utf-8" : null, in);
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-cache");
        r.setResponseHeaders(h);
        return r;
    }

    static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<>(), null);
    }

    /** What the web app can ask the phone to do. */
    class Bridge {
        /** Saves a file. Pictures go to Pictures/RGF Thumb Studio (shows in the Gallery), other files to Download/RGF Thumb Studio. */
        @JavascriptInterface
        public String save(String b64, String name, String mime) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                boolean img = mime != null && mime.startsWith("image/");
                String dir = (img ? Environment.DIRECTORY_PICTURES : Environment.DIRECTORY_DOWNLOADS) + "/RGF Thumb Studio";
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, dir);
                Uri coll = img ? MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                        : MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                Uri u = getContentResolver().insert(coll, v);
                if (u == null) return "";
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(bytes); }
                return dir;
            } catch (Exception e) {
                return "";
            }
        }

        /** Opens Android's share menu (YouTube Studio, Drive, Messages, ...). */
        @JavascriptInterface
        public boolean share(String b64, String name, String mime) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                File d = new File(getCacheDir(), "share");
                d.mkdirs();
                File[] old = d.listFiles();
                if (old != null) for (File f : old) f.delete();
                File f = new File(d, name);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(bytes); }
                Uri u = FileProvider.getUriForFile(MainActivity.this, "com.retrogodfox.thumbstudio.files", f);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(i, "Share thumbnail")));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void sharedDone() { sharedIn = null; }

        @JavascriptInterface
        public boolean samNative() { return true; }

        /** Starts the native picture analysis; answers later through window.rgfSamDone / rgfSamFail. */
        @JavascriptInterface
        public void samEncode(int id, String b64, int w, int h) {
            new Thread(() -> {
                try {
                    if (sam == null) sam = new SamNative(getApplicationContext());
                    sam.load(pct -> js("window.rgfSamProgress && rgfSamProgress(" + pct + ")"));
                    byte[] rgba = Base64.decode(b64, Base64.DEFAULT);
                    long t0 = System.currentTimeMillis();
                    Map<String, Object[]> o = sam.encode(rgba, w, h);
                    samOut = o;
                    StringBuilder meta = new StringBuilder("{");
                    for (Map.Entry<String, Object[]> e : o.entrySet()) {
                        meta.append('"').append(e.getKey()).append("\":").append(java.util.Arrays.toString((long[]) e.getValue()[0])).append(',');
                    }
                    meta.append("\"ms\":").append(System.currentTimeMillis() - t0).append('}');
                    js("window.rgfSamDone && rgfSamDone(" + id + "," + meta + ")");
                } catch (Throwable e) {
                    String m = String.valueOf(e.getMessage()).replaceAll("[^A-Za-z0-9 .,:()_-]", " ");
                    js("window.rgfSamFail && rgfSamFail(" + id + ",'" + m + "')");
                }
            }, "sam").start();
        }

        @JavascriptInterface
        public void samFree() { samOut = null; }

        /** Second screen: 0 = none, 1 = there but the tools are not on it, 2 = tools are on it. */
        @JavascriptInterface
        public int screen2() {
            MainActivity m = main;
            SecondScreen sc = m == null ? null : m.second;
            if (sc == null || !sc.available()) return 0;
            return sc.showing() ? 2 : 1;
        }

        @JavascriptInterface
        public void screen2On(boolean on) {
            MainActivity m = main;
            if (m == null || m.second == null) return;
            m.runOnUiThread(() -> { m.second.setWanted(on); m.dualChanged(); });
        }

        /** Passes a message (JSON text) to the web app in the other screen's window. */
        @JavascriptInterface
        public void dualSend(String msg) {
            MainActivity other = isTools() ? main : tools;
            if (other == null || other.web == null) return;
            String q = org.json.JSONObject.quote(msg);
            other.runOnUiThread(() -> other.web.evaluateJavascript("window.rgfDualRecv && rgfDualRecv(" + q + ")", null));
        }
    }
}
