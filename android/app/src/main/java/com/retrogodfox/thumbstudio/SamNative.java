package com.retrogodfox.thumbstudio;

import android.content.Context;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;

/**
 * The heavy half of the cut-out tool (looking at the whole picture), run natively on the phone's CPU cores.
 * Many Android handhelds have an old 32-bit web engine that runs out of memory doing this, and native is faster anyway.
 * The small half (turning taps into an outline) stays in the web app.
 */
class SamNative {
    static final String URL_ENC = "https://huggingface.co/Xenova/slimsam-77-uniform/resolve/main/onnx/vision_encoder_quantized.onnx";
    static final int S = 1024;
    static final float[] MEAN = {0.485f, 0.456f, 0.406f}, STD = {0.229f, 0.224f, 0.225f};

    interface Progress { void at(int pct); }

    final Context ctx;
    OrtEnvironment env;
    OrtSession enc;

    SamNative(Context c) { ctx = c; }

    File modelFile() { return new File(new File(ctx.getFilesDir(), "models"), "slimsam_vision_encoder_q8.onnx"); }

    synchronized void load(Progress p) throws Exception {
        if (enc != null) return;
        File f = modelFile();
        if (!f.exists() || f.length() < 1_000_000) download(f, p);
        env = OrtEnvironment.getEnvironment();
        OrtSession.SessionOptions o = new OrtSession.SessionOptions();
        o.setIntraOpNumThreads(Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors())));
        o.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT);
        enc = env.createSession(f.getAbsolutePath(), o);
    }

    void download(File f, Progress p) throws Exception {
        f.getParentFile().mkdirs();
        File tmp = new File(f.getPath() + ".part");
        HttpURLConnection c = (HttpURLConnection) new URL(URL_ENC).openConnection();
        c.setInstanceFollowRedirects(true);
        c.setConnectTimeout(20000);
        c.setReadTimeout(60000);
        int code = c.getResponseCode();
        if (code != 200) throw new Exception("download failed (" + code + ")");
        long total = c.getContentLengthLong(), got = 0;
        int last = -1;
        try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(tmp)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) {
                out.write(b, 0, n);
                got += n;
                if (total > 0) { int pct = (int) (got * 100 / total); if (pct != last) { last = pct; p.at(pct); } }
            }
        }
        if (!tmp.renameTo(f)) throw new Exception("could not save the model");
    }

    /**
     * rgba: the picture already shrunk so its longest side is 1024 (w x h, 4 bytes per pixel).
     * Returns each model output as name -> {dims, float data}.
     */
    synchronized Map<String, Object[]> encode(byte[] rgba, int w, int h) throws Exception {
        float[] px = new float[3 * S * S]; // padded with 0 to 1024 x 1024, like the web version
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
            int i = (y * w + x) * 4, o = y * S + x;
            for (int ch = 0; ch < 3; ch++) px[ch * S * S + o] = ((rgba[i + ch] & 255) / 255f - MEAN[ch]) / STD[ch];
        }
        String in = enc.getInputNames().iterator().next();
        Map<String, Object[]> res = new LinkedHashMap<>();
        try (OnnxTensor t = OnnxTensor.createTensor(env, FloatBuffer.wrap(px), new long[]{1, 3, S, S});
             OrtSession.Result r = enc.run(Collections.singletonMap(in, t))) {
            for (Map.Entry<String, ai.onnxruntime.OnnxValue> e : r) {
                OnnxTensor ot = (OnnxTensor) e.getValue();
                FloatBuffer fb = ot.getFloatBuffer();
                ByteBuffer bb = ByteBuffer.allocate(fb.remaining() * 4).order(ByteOrder.LITTLE_ENDIAN);
                bb.asFloatBuffer().put(fb);
                res.put(e.getKey(), new Object[]{ot.getInfo().getShape(), bb.array()});
            }
        }
        return res;
    }
}
