package bg.morningtraining;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.support.customtabs.ICustomTabsCallback;
import android.support.customtabs.ICustomTabsService;
import android.util.Base64;
import android.view.Gravity;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.DeflaterOutputStream;
import org.json.JSONTokener;

/**
 * Отваря уеб версията на цял екран през браузъра на телефона (Trusted Web Activity). Google не позволява вход във вграден WebView,
 * а тук входът е в истинския браузър. Тренировките от версиите до 1.7 се предават в частта след #, която не се изпраща по мрежата.
 */
public class MainActivity extends Activity {
    private static final String SITE = "https://grainovski.github.io/morning-training/", CHROME = "com.android.chrome";
    private static final String SERVICE = "android.support.customtabs.action.CustomTabsService", TWA = "androidx.browser.trusted.category.TrustedWebActivities";
    private static final int COLOR = 0xffd6e6ee;
    private final Handler hand = new Handler();
    private TextView text;
    private WebView web;
    private ServiceConnection link;
    private boolean moved, opened;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null && state.getBoolean("opened")) { finish(); return; }
        text = new TextView(this);
        text.setText("Отваряне…");
        text.setTextSize(20);
        text.setTextColor(0xff142f40);
        text.setGravity(Gravity.CENTER);
        text.setPadding(48, 48, 48, 48);
        text.setBackgroundColor(COLOR);
        setContentView(text);
        String old = getPreferences(MODE_PRIVATE).getString("old", null);
        if (old != null || !new File(getApplicationInfo().dataDir, "app_webview").exists()) go(old == null ? "" : old); else readOld();
    }

    /** Чете дневника, който старото приложение пазеше в WebView. Ако не успее до 6 секунди, ще опита пак при следващото отваряне. */
    private void readOld() {
        hand.postDelayed(new Runnable() { @Override public void run() { go(""); } }, 6000);
        try {
            web = new WebView(this);
            web.getSettings().setJavaScriptEnabled(true);
            web.getSettings().setDomStorageEnabled(true);
            web.getSettings().setAllowFileAccess(true);
            web.setWebViewClient(new WebViewClient() {
                @Override public void onPageFinished(WebView v, String url) {
                    v.evaluateJavascript("old()", new ValueCallback<String>() {
                        @Override public void onReceiveValue(String r) {
                            try {
                                Object o = new JSONTokener(r).nextValue();
                                if (!(o instanceof String)) return;
                                String s = ((String) o).isEmpty() ? "" : pack((String) o);
                                getPreferences(MODE_PRIVATE).edit().putString("old", s).apply();
                                go(s);
                            } catch (Exception e) { go(""); }
                        }
                    });
                }
            });
            web.loadUrl("file:///android_asset/move.html");
        } catch (RuntimeException e) { go(""); }
    }

    private static String pack(String s) throws java.io.IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        DeflaterOutputStream z = new DeflaterOutputStream(b);
        z.write(s.getBytes("UTF-8"));
        z.close();
        return Base64.encodeToString(b.toByteArray(), Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
    }

    private void go(String old) {
        if (moved || isFinishing()) return;
        moved = true;
        final Uri url = Uri.parse(old.isEmpty() ? SITE : SITE + "#from=" + old);
        final String browser = provider();
        if (browser == null) { open(url, null, null); return; }
        // Ако браузърът не отговори, страницата се отваря в него по обикновения начин.
        hand.postDelayed(new Runnable() { @Override public void run() { open(url, browser, null); } }, 5000);
        link = new ServiceConnection() {
            @Override public void onServiceConnected(ComponentName n, IBinder b) {
                IBinder session = null;
                try {
                    ICustomTabsService s = ICustomTabsService.Stub.asInterface(b);
                    s.warmup(0);
                    Callback c = new Callback();
                    if (s.newSession(c)) { session = c.asBinder(); s.validateRelationship(c, 2, Uri.parse("https://grainovski.github.io"), null); }
                } catch (Exception e) { /* остава обикновеното отваряне */ }
                open(url, browser, session);
            }
            @Override public void onServiceDisconnected(ComponentName n) { }
        };
        try { if (!bindService(new Intent(SERVICE).setPackage(browser), link, Context.BIND_AUTO_CREATE | Context.BIND_WAIVE_PRIORITY)) open(url, browser, null); }
        catch (RuntimeException e) { open(url, browser, null); }
    }

    /** Chrome, ако го има, защото входът с Google в него е най-сигурен; иначе браузърът по подразбиране или друг, който може да показва приложения на цял екран. */
    private String provider() {
        PackageManager pm = getPackageManager();
        List<String> all = new ArrayList<String>();
        for (ResolveInfo r : pm.queryIntentServices(new Intent(SERVICE).addCategory(TWA), PackageManager.GET_RESOLVED_FILTER)) all.add(r.serviceInfo.packageName);
        if (all.contains(CHROME)) return CHROME;
        ResolveInfo d = pm.resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com")).addCategory(Intent.CATEGORY_BROWSABLE), PackageManager.MATCH_DEFAULT_ONLY);
        if (d != null && all.contains(d.activityInfo.packageName)) return d.activityInfo.packageName;
        return all.isEmpty() ? null : all.get(0);
    }

    private void open(Uri url, String browser, IBinder session) {
        if (opened || isFinishing()) return;
        opened = true;
        Bundle x = new Bundle();
        x.putBinder("android.support.customtabs.extra.SESSION", session);
        Intent i = new Intent(Intent.ACTION_VIEW, url).putExtras(x).putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", COLOR);
        if (browser != null) i.setPackage(browser);
        if (session != null) i.putExtra("android.support.customtabs.extra.LAUNCH_AS_TRUSTED_WEB_ACTIVITY", true);
        try { startActivity(i); }
        catch (ActivityNotFoundException e) { text.setText("На телефона няма браузър. Инсталирайте Chrome и отворете приложението отново."); opened = false; }
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); out.putBoolean("opened", opened); }
    /** Човекът се е върнал от уеб версията, значи излиза. */
    @Override protected void onRestart() { super.onRestart(); if (opened) finish(); }
    @Override protected void onDestroy() {
        hand.removeCallbacksAndMessages(null);
        if (link != null) try { unbindService(link); } catch (IllegalArgumentException e) { /* не е било свързано */ }
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private static class Callback extends ICustomTabsCallback.Stub {
        @Override public void onNavigationEvent(int e, Bundle x) { }
        @Override public void extraCallback(String n, Bundle x) { }
        @Override public void onMessageChannelReady(Bundle x) { }
        @Override public void onPostMessage(String m, Bundle x) { }
        @Override public void onRelationshipValidationResult(int r, Uri o, boolean ok, Bundle x) { }
        @Override public Bundle extraCallbackWithResult(String n, Bundle x) { return null; }
    }
}
