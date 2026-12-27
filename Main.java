package tw.lampreader;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;
import org.json.*;

public class Main extends Activity {
    WebView web;
    boolean had, down, held;
    void send(String k) {
        web.evaluateJavascript("tvKey('" + k + "')", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if ("\"exit\"".equals(v)) finish(); }
        });
    }
    boolean allowed() {
        if (Build.VERSION.SDK_INT >= 30) {
            try { return (Boolean) Environment.class.getMethod("isExternalStorageManager").invoke(null); }
            catch (Exception e) { return false; }
        }
        return checkSelfPermission("android.permission.READ_EXTERNAL_STORAGE") == 0;
    }
    void ask() {
        if (Build.VERSION.SDK_INT < 30) {
            requestPermissions(new String[]{"android.permission.READ_EXTERNAL_STORAGE"}, 1);
            return;
        }
        try {
            startActivity(new Intent("android.settings.MANAGE_APP_ALL_FILES_ACCESS_PERMISSION", Uri.parse("package:" + getPackageName())));
        } catch (Exception e) {
            try { startActivity(new Intent("android.settings.MANAGE_ALL_FILES_ACCESS_PERMISSION")); }
            catch (Exception ignored) { }
        }
    }
    static WebResourceResponse reply(String type, InputStream in) {
        return new WebResourceResponse(type, "utf-8", in);
    }
    static WebResourceResponse json(Object o) throws IOException {
        return reply("application/json", new ByteArrayInputStream(o.toString().getBytes("utf-8")));
    }
    WebResourceResponse serve(Uri u) throws Exception {
        String c = u.getPath(), p = u.getQueryParameter("p");
        if (c.equals("/index.html")) return reply("text/html", getAssets().open("index.html"));
        if (c.equals("/roots")) {
            JSONArray a = new JSONArray();
            for (File f : getExternalFilesDirs(null)) {
                if (f == null) continue;
                String path = f.getAbsolutePath();
                int i = path.indexOf("/Android/");
                if (i > 0) a.put(new JSONObject().put("n", path.substring(0, i)).put("d", true));
            }
            return json(a);
        }
        if (c.equals("/ls")) {
            JSONArray a = new JSONArray();
            File[] list = new File(p).listFiles();
            if (list != null) for (File f : list)
                if (!f.getName().startsWith(".")) a.put(new JSONObject().put("n", f.getName()).put("d", f.isDirectory()).put("s", f.length()));
            return json(a);
        }
        if (c.equals("/fonts")) {
            JSONArray a = new JSONArray();
            for (File dir : getExternalFilesDirs(null)) {
                if (dir == null) continue;
                String path = dir.getAbsolutePath();
                int i = path.indexOf("/Android/");
                if (i < 0) continue;
                File[] list = new File(path.substring(0, i), "fonts").listFiles();
                if (list != null) for (File f : list)
                    if (!f.getName().startsWith(".") && f.getName().toLowerCase().matches(".*\\.(ttf|otf|woff2?)")) a.put(f.getAbsolutePath());
            }
            return json(a);
        }
        if (c.equals("/stat")) return json(new JSONObject().put("s", new File(p).length()));
        if (c.equals("/read")) {
            byte[] b = new byte[Integer.parseInt(u.getQueryParameter("n"))];
            RandomAccessFile f = new RandomAccessFile(p, "r");
            try { f.seek(Long.parseLong(u.getQueryParameter("o"))); f.readFully(b); }
            finally { f.close(); }
            return reply("application/octet-stream", new ByteArrayInputStream(b));
        }
        return null;
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setDatabaseEnabled(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!"app.local".equals(u.getHost())) return null;
                try { return serve(u); } catch (Exception e) { return null; }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return true; }
        });
        web.setKeepScreenOn(true);
        setContentView(web);
        had = allowed();
        web.loadUrl("https://app.local/index.html");
        if (!had) ask();
    }
    @Override protected void onResume() {
        super.onResume();
        if (!had && allowed()) { had = true; web.reload(); }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        String k;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_LEFT: k = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: k = "right"; break;
            case KeyEvent.KEYCODE_DPAD_UP: k = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: k = "down"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER: k = "ok"; break;
            case KeyEvent.KEYCODE_MENU: k = "menu"; break;
            case KeyEvent.KEYCODE_BACK: k = "back"; break;
            default: return super.dispatchKeyEvent(e);
        }
        boolean press = e.getAction() == KeyEvent.ACTION_DOWN;
        if (!k.equals("ok")) {
            if (press) send(k);
        } else if (press) {
            if (e.getRepeatCount() == 0) { down = true; held = false; }
            else if (down && !held && e.getEventTime() - e.getDownTime() >= 600) { held = true; send("long"); }
        } else {
            if (down && !held) send("ok");
            down = false;
        }
        return true;
    }
}
