package app.closer.reader;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.os.*;
import android.provider.Settings;
import android.speech.tts.*;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import java.util.Locale;

public final class MainActivity extends Activity {
    private WebView web;
    private Catalog catalog;
    private TextToSpeech tts;
    private volatile boolean ready;
    private static final String HOME="file:///android_asset/index.html";

    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        catalog=new Catalog(this);
        web=new WebView(this);
        web.setBackgroundColor(0xfff9f8f3);
        FrameLayout container=new FrameLayout(this);
        container.addView(web);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            container.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(container);
        WebSettings prefs=web.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public void onPageFinished(WebView w,String url){if(HOME.equals(url))openVerse();}
        });
        web.addJavascriptInterface(new Bridge(),"Closer");
        web.loadUrl(HOME);
        tts=new TextToSpeech(getApplicationContext(),status->{
            if(status==TextToSpeech.SUCCESS)ready=tts.setLanguage(Locale.US)>=0;
        });
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){
            public void onStart(String id){}
            public void onDone(String id){if("last".equals(id))finishAudio();}
            public void onError(String id){finishAudio();}
        });
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
          android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::navigateBack);
    }
    private void finishAudio(){runOnUiThread(()->{if(web!=null)web.evaluateJavascript("hush()",null);});}
    private void openVerse(){
        if(getIntent().getBooleanExtra("daily",false)){
            getIntent().removeExtra("daily");
            web.evaluateJavascript("go('reader',daily())",null);
        }
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);openVerse();}
    @Override protected void onResume(){
        super.onResume();
        VerseWidget.update(this);
        web.evaluateJavascript("if(typeof resumeApp==='function')resumeApp()",null);
    }
    private void navigateBack(){web.evaluateJavascript("previous()",value->{if(!"true".equals(value))moveTaskToBack(true);});}
    // Fallback for Android 9–12. API 33+ uses the registered platform dispatcher above.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed(){navigateBack();}
    @Override protected void onDestroy(){
        ready=false;tts.stop();tts.shutdown();web.destroy();web=null;
        super.onDestroy();
    }
    private final class Bridge {
        @JavascriptInterface public String apps(){catalog.refresh(MainActivity.this);return catalog.asJson();}
        @JavascriptInterface public void configure(String groups,int limit,int mode){
            catalog.prefs.edit().putString("overrides",groups).putInt("minutes",Math.min(1440,Math.max(1,limit)))
                .putInt("mode",mode).apply();
        }
        @JavascriptInterface public boolean enabled(){return PauseService.connected;}
        @JavascriptInterface public long used(){return Usage.today(catalog.prefs);}
        @JavascriptInterface public String report(){return Usage.report(catalog.prefs);}
        @JavascriptInterface public boolean shortsEnabled(){return ShortsService.connected;}
        @JavascriptInterface public boolean pinVerse(){
            AppWidgetManager manager=AppWidgetManager.getInstance(MainActivity.this);
            if(!manager.isRequestPinAppWidgetSupported())return false;
            return manager.requestPinAppWidget(VerseWidget.name(MainActivity.this),null,null);
        }
        @JavascriptInterface public void access(){runOnUiThread(()->startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));}
        @JavascriptInterface public void stop(){tts.stop();}
        @JavascriptInterface public boolean speak(String text){
            if(!ready)return false;
            tts.stop();
            while(text.length()>0){
                int end=Math.min(3000,text.length());
                if(end<text.length())end=Math.max(1,text.lastIndexOf(' ',end));
                String part=text.substring(0,end);text=text.substring(end).trim();
                if(tts.speak(part,TextToSpeech.QUEUE_ADD,null,text.isEmpty()?"last":"part")==TextToSpeech.ERROR)return false;
            }
            return true;
        }
    }
}
