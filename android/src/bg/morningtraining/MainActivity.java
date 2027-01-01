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
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Показва приложението от файла в assets и му дава гласа на телефона, входа с Google през Android и връщането от Withings. */
public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private static final String GOOGLE = "com.google", PAGE = "file:///android_asset/index.html";
    private static final int CHOOSE = 1, CONSENT = 2, SAVE = 3, OPEN = 4, NOTE = 5;
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean voiceReady;
    private volatile String returned = "";   // отговорът от Withings, докато страницата го поеме
    private String copy;   // резервното копие, докато човекът избере къде да го запише
    private ValueCallback<Uri[]> pick;   // страницата чака избран файл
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
        s.setAllowFileAccess(false);   // страницата е в assets и не ѝ трябват файловете на телефона
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Voice(), "AndroidVoice");
        web.addJavascriptInterface(new Phone(), "AndroidApp");
        // В приложението се показва само собствената му страница; всичко друго отива в браузъра.
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { if (url.startsWith(PAGE)) return false; browse(url); return true; }
        });
        // „Върни от копие“: телефонът показва файловете си и дава на страницата само избрания.
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
                if (pick != null) pick.onReceiveValue(null);
                pick = done;
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN); }
                catch (ActivityNotFoundException e) { pick = null; return false; }
                return true;
            }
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
        Uri file = result == RESULT_OK && data != null ? data.getData() : null;
        if (kind == OPEN) {
            if (pick != null) pick.onReceiveValue(file == null ? null : new Uri[] {file});
            pick = null;
            return;
        }
        if (kind == SAVE) { if (file != null && copy != null) store(file, copy); copy = null; return; }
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

    // ───────── Известия: от Android 13 се искат, преди това са разрешени, докато човекът не ги спре ─────────
    private static final String NOTIFY = "android.permission.POST_NOTIFICATIONS";
    private long askedAt;
    private void askNotify(boolean settings) {
        if (!settings && Build.VERSION.SDK_INT >= 33) { askedAt = SystemClock.elapsedRealtime(); requestPermissions(new String[] {NOTIFY}, NOTE); return; }
        try { startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName())); }
        catch (ActivityNotFoundException e) { /* няма такъв екран */ }
    }
    @Override public void onRequestPermissionsResult(int kind, String[] names, int[] results) {
        if (kind != NOTE) return;
        // отказ без прозорец идва веднага: Android вече не пита и остават само настройките
        boolean silent = !Reminders.allowed(this) && SystemClock.elapsedRealtime() - askedAt < 400;
        if (silent) askNotify(true);
        web.evaluateJavascript("window.MTapp && MTapp.notified && MTapp.notified()", null);
    }

    // ───────── Резервно копие ─────────
    private void store(Uri file, String text) {
        boolean ok = false;
        try (OutputStream o = getContentResolver().openOutputStream(file, "wt")) {
            if (o != null) { o.write(text.getBytes(StandardCharsets.UTF_8)); ok = true; }
        } catch (IOException | RuntimeException e) { ok = false; }
        web.evaluateJavascript("window.MTapp && MTapp.saved && MTapp.saved(" + ok + ")", null);
    }

    private class Phone {
        /** Записва резервното копие там, където човекът избере. */
        @JavascriptInterface public void save(final String name, final String text) {
            runOnUiThread(new Runnable() { @Override public void run() {
                copy = text;
                try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE); }
                catch (ActivityNotFoundException e) { copy = null; web.evaluateJavascript("MTapp.saved(false)", null); }
            } });
        }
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
        /** Напомнянията: програмата като JSON, празно ги спира. Връща часа на следващото или 0. */
        @JavascriptInterface public double remind(String plan) { return Reminders.set(MainActivity.this, plan == null ? "" : plan); }
        @JavascriptInterface public boolean canNotify() { return Reminders.allowed(MainActivity.this); }
        /** Иска разрешение за известия; ако Android вече не пита, отваря настройките им. */
        @JavascriptInterface public void askNotify() { runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.askNotify(false); } }); }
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
