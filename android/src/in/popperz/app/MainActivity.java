package in.popperz.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Shows the PopperzIn website as an app.
 * The page itself comes from the internet, so website changes appear without a new APK.
 * Pictures, fonts and the opening film come from inside the APK, so they start at once,
 * and the whole site is inside it too, for when there is no internet.
 */
public class MainActivity extends Activity {
    /** The website's address. Change this when the site moves to its final address. */
    static final String HOME = "https://adhil-bit.github.io/aps-firwork/site/";

    private WebView web;
    private volatile boolean offline = false;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        final FrameLayout box = new FrameLayout(this);
        box.setBackgroundColor(0xff07090a);
        web = new WebView(this);
        web.setBackgroundColor(0xff07090a);
        box.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(box);
        if (Build.VERSION.SDK_INT >= 30) { // keep the page clear of the status bar, notch and keyboard
            box.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                    android.graphics.Insets b = in.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    v.setPadding(b.left, b.top, b.right, b.bottom);
                    return WindowInsets.CONSUMED;
                }
            });
            getWindow().setDecorFitsSystemWindows(false);
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " PopperzInApp/1");
        web.setWebViewClient(new Client());
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String full = u.buildUpon().clearQuery().fragment(null).build().toString();
            if (!"GET".equals(r.getMethod()) || !full.startsWith(HOME)) return null;
            String path = full.substring(HOME.length());
            boolean fixed = path.startsWith("media/") || path.startsWith("fonts/") || path.startsWith("icons/");
            if (!fixed && !offline) return null;
            if (path.isEmpty()) path = "index.html";
            try {
                InputStream in = getAssets().open("site/" + path);
                String t = type(path);
                return new WebResourceResponse(t, t.startsWith("text/") ? "utf-8" : null, in);
            } catch (IOException e) {
                return offline ? new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null,
                        new ByteArrayInputStream(new byte[0])) : null;
            }
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame() && !offline && r.getUrl().toString().startsWith(HOME)) {
                offline = true;
                v.loadUrl(HOME);
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (u.toString().startsWith(HOME)) return false;
            String k = u.getScheme();
            if ("https".equals(k) || "http".equals(k) || "tel".equals(k) || "mailto".equals(k) || "whatsapp".equals(k)) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException e) { /* nothing on the phone opens this link */ }
            }
            return true;
        }
    }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".mp4")) return "video/mp4";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { ((FrameLayout) web.getParent()).removeView(web); web.destroy(); super.onDestroy(); }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
