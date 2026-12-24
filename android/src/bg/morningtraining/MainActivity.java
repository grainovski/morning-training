package bg.morningtraining;

import android.app.Activity;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.util.Locale;

/** Показва приложението от файла в assets и му дава гласа на телефона. */
public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean voiceReady;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        tts = new TextToSpeech(this, this);
        web = new WebView(this);
        web.setBackgroundColor(0xffd6e6ee);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Voice(), "AndroidVoice");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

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
