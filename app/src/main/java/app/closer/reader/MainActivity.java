package app.closer.reader;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.content.res.Configuration;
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
    private final java.util.concurrent.ExecutorService statsWorker=java.util.concurrent.Executors.newSingleThreadExecutor();
    private TextToSpeech tts;
    private volatile boolean ready;
    private static final String HOME="file:///android_asset/index.html";

    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        catalog=new Catalog(this);
        web=new WebView(this);
        applyAppearance();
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
    private void applyAppearance(){
        int surface=getColor(R.color.surface);
        boolean light=getResources().getBoolean(R.bool.light_bars);
        web.setBackgroundColor(surface);
        getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(surface));
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController bars=getWindow().getInsetsController();
            int icons=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if(bars!=null)bars.setSystemBarsAppearance(light?icons:0,icons);
        }else{
            getWindow().setStatusBarColor(surface);
            getWindow().setNavigationBarColor(surface);
            getWindow().getDecorView().setSystemUiVisibility(light?View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR:0);
        }
    }
    @Override public void onConfigurationChanged(Configuration config){
        super.onConfigurationChanged(config);
        applyAppearance();
        web.evaluateJavascript("window.matchAppearance?.()",null);
        VerseWidget.update(this);
    }
    private void finishAudio(){runOnUiThread(()->{if(web!=null)web.evaluateJavascript("hush()",null);});}
    private void openVerse(){
        if(getIntent().getBooleanExtra("plan",false)){
            getIntent().removeExtra("plan");
            web.evaluateJavascript("openPlan()",null);
        }
        if(getIntent().getBooleanExtra("daily",false)){
            getIntent().removeExtra("daily");
            web.evaluateJavascript("openDailyVerse()",null);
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
        statsWorker.shutdownNow();
        ready=false;tts.stop();tts.shutdown();web.destroy();web=null;
        super.onDestroy();
    }
    private final class Bridge {
        @JavascriptInterface public String versionName(){
            try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
            catch(android.content.pm.PackageManager.NameNotFoundException e){return "";}
        }
        @JavascriptInterface public boolean isDark(){return !getResources().getBoolean(R.bool.light_bars);}
        @JavascriptInterface public boolean animationsEnabled(){return android.animation.ValueAnimator.areAnimatorsEnabled();}
        @JavascriptInterface public String apps(){catalog.refresh(MainActivity.this);return catalog.asJson();}
        @JavascriptInterface public String appIcon(String pkg){return catalog.icon(MainActivity.this,pkg);}
        @JavascriptInterface public boolean usageAllowed(){return PhoneTime.allowed(MainActivity.this);}
        @JavascriptInterface public void loadUsage(int ticket){
            statsWorker.execute(()->{
                String data=PhoneTime.snapshot(MainActivity.this);
                runOnUiThread(()->{
                    if(web!=null)web.evaluateJavascript("window.receiveUsage?.("+ticket+","+org.json.JSONObject.quote(data)+")",null);
                });
            });
        }
        @JavascriptInterface public void usageSettings(){
            runOnUiThread(()->{
                Intent settings=new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
                try{
                    startActivity(new Intent(settings).setData(android.net.Uri.parse("package:"+getPackageName())));
                }catch(ActivityNotFoundException missing){
                    try{startActivity(settings);}catch(ActivityNotFoundException e){
                        android.widget.Toast.makeText(MainActivity.this,"Find Usage access in Android settings",android.widget.Toast.LENGTH_LONG).show();
                    }
                }
            });
        }
        @JavascriptInterface public String appUsage(){return Usage.appUsage(catalog.prefs);}
        @JavascriptInterface public void configure(String groups,int limit,int mode,String budgets,String planApp){
            catalog.prefs.edit().putString("overrides",groups).putInt("minutes",Math.min(1440,Math.max(1,limit)))
                .putInt("mode",Math.min(2,Math.max(0,mode))).putString("budgets",budgets).putString("planApp",planApp).apply();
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
