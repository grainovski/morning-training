package bg.morningtraining;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.accounts.AccountManagerCallback;
import android.accounts.AccountManagerFuture;
import android.accounts.OperationCanceledException;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Показва приложението от файла в assets и му дава гласа на телефона, входа с Google през Android и връщането от Withings. */
public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private static final String GOOGLE = "com.google", PAGE = "file:///android_asset/index.html";
    private static final int CHOOSE = 1, CONSENT = 2;
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean voiceReady;
    private volatile String returned = "";   // отговорът от Withings, докато страницата го поеме
    private Ask waiting;   // заявката, която чака избор на профил или съгласие

    /** Една заявка за вход от страницата. */
    private static class Ask {
        final int id; final String scope; String email; boolean chosen;
        Ask(int id, String email, String scope) { this.id = id; this.email = email; this.scope = scope; }
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        tts = new TextToSpeech(this, this);
        web = new WebView(this);
        web.setBackgroundColor(0xffd6e6ee);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Voice(), "AndroidVoice");
        web.addJavascriptInterface(new Phone(), "AndroidApp");
        // В приложението се показва само собствената му страница; всичко друго отива в браузъра.
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { if (url.startsWith(PAGE)) return false; browse(url); return true; }
        });
        setContentView(web);
        if (state == null) take(getIntent());
        web.loadUrl(PAGE);
    }

    // ───────── Връщане от Withings: bgmorningtraining://withings?code=…&state=… Страницата проверява state. ─────────
    private void take(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"bgmorningtraining".equals(u.getScheme()) || !"withings".equals(u.getHost())) return;
        try { returned = new JSONObject().put("code", u.getQueryParameter("code")).put("state", u.getQueryParameter("state")).toString(); } catch (JSONException e) { returned = ""; }
        i.setData(null);
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); if (!returned.isEmpty()) web.evaluateJavascript("window.MTapp && MTapp.returned()", null); }

    private void browse(String url) {
        if (!url.startsWith("https://")) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { /* няма браузър */ }
    }

    // ───────── Вход с Google през профилите на телефона. Паролата остава в Android, приложението получава само временен достъп. ─────────
    private void token(final Ask a, final boolean quiet) {
        AccountManager am = AccountManager.get(this);
        boolean known = false;
        for (Account x : am.getAccountsByType(GOOGLE)) known |= x.name.equalsIgnoreCase(a.email);
        if (quiet ? a.email.isEmpty() : !known && !a.chosen) {   // първи вход или профил, който приложението още не вижда
            if (quiet) { answer(a, null, "closed"); return; }
            if (!hold(a)) return;
            Account last = a.email.isEmpty() ? null : new Account(a.email, GOOGLE);
            try { startActivityForResult(AccountManager.newChooseAccountIntent(last, null, new String[] {GOOGLE}, null, null, null, null), CHOOSE); }
            catch (ActivityNotFoundException e) { waiting = null; answer(a, null, "nogoogle"); }
            return;
        }
        am.getAuthToken(new Account(a.email, GOOGLE), "oauth2:" + a.scope, null, false, new AccountManagerCallback<Bundle>() {
            @Override public void run(AccountManagerFuture<Bundle> f) {
                try {
                    Bundle b = f.getResult();
                    String t = b.getString(AccountManager.KEY_AUTHTOKEN);
                    Intent ask = b.getParcelable(AccountManager.KEY_INTENT);
                    if (t != null) answer(a, t, null);
                    else if (ask == null) answer(a, null, "denied");
                    else if (quiet) answer(a, null, "closed");
                    else if (hold(a)) { ask.setFlags(ask.getFlags() & ~Intent.FLAG_ACTIVITY_NEW_TASK); startActivityForResult(ask, CONSENT); }
                } catch (OperationCanceledException e) { answer(a, null, "denied"); }
                catch (IOException e) { answer(a, null, "offline"); }
                catch (Exception e) { answer(a, null, "android:" + e.getMessage()); }
            }
        }, new Handler(Looper.getMainLooper()));
    }
    private boolean hold(Ask a) { if (waiting != null) { answer(a, null, "closed"); return false; } waiting = a; return true; }

    @Override protected void onActivityResult(int kind, int result, Intent data) {
        super.onActivityResult(kind, result, data);
        Ask a = waiting;
        if (a == null || kind != CHOOSE && kind != CONSENT) return;
        waiting = null;
        if (result != RESULT_OK) { answer(a, null, "closed"); return; }
        if (kind == CHOOSE) {
            String name = data == null ? null : data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (name == null) { answer(a, null, "closed"); return; }
            a.email = name;
            a.chosen = true;
        }
        token(a, false);
    }

    private void answer(Ask a, String token, String error) {
        try {
            JSONObject o = new JSONObject().put("email", a.email).put("token", token).put("error", error);
            web.evaluateJavascript("window.MTapp && MTapp.token(" + a.id + "," + o + ")", null);
        } catch (JSONException e) { /* само низове, не се случва */ }
    }

    private class Phone {
        @JavascriptInterface public void token(int id, String email, String scope, final boolean quiet) {
            final Ask a = new Ask(id, email == null ? "" : email, scope);
            runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.token(a, quiet); } });
        }
        /** Забравя изтекъл или отказан достъп, за да се издаде нов. */
        @JavascriptInterface public void drop(String token) { AccountManager.get(MainActivity.this).invalidateAuthToken(GOOGLE, token); }
        @JavascriptInterface public void open(final String url) { runOnUiThread(new Runnable() { @Override public void run() { browse(url); } }); }
        /** Инсталираната версия: „номер име“, например „10 1.10“. */
        @JavascriptInterface public String version() {
            try { PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0); return p.versionCode + " " + p.versionName; } catch (PackageManager.NameNotFoundException e) { return ""; }
        }
        @JavascriptInterface public String returned() { String r = returned; returned = ""; return r; }
    }

    // ───────── Глас ─────────
    @Override public void onInit(int status) {
        if (status != TextToSpeech.SUCCESS || tts == null) return;
        int r = tts.setLanguage(new Locale("bg", "BG"));
        voiceReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
    }

    private class Voice {
        @JavascriptInterface public void speak(String text) { if (voiceReady) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "mt"); }
        @JavascriptInterface public boolean ready() { return voiceReady; }
        @JavascriptInterface public void stop() { if (voiceReady) tts.stop(); }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.androidBack ? androidBack() : false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) { if (!"true".equals(handled)) finish(); }
        });
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); if (voiceReady) tts.stop(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); web.destroy(); super.onDestroy(); }
}
