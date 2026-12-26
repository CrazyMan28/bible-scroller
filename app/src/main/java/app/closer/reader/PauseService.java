package app.closer.reader;

import android.accessibilityservice.AccessibilityService;
import android.app.KeyguardManager;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.view.*;
import android.view.accessibility.AccessibilityEvent;
import android.widget.*;

/** Observes window transitions only. No screen content or usage history is read. */
public final class PauseService extends AccessibilityService {
    static volatile boolean connected;
    private final Handler h=new Handler(Looper.getMainLooper());
    private Catalog apps;
    private WindowManager wm;
    private View overlay;
    private LinearLayout card;
    private String current="",home="";
    private boolean active,fun,extra;
    private long lastTick,remaining;
    private int minutes=10;
    @Override public void onConfigurationChanged(android.content.res.Configuration config){
        super.onConfigurationChanged(config);
        if(overlay!=null){
            card.setBackground(bg(getColor(R.color.surface)));
            refreshColors(card);
        }
    }
    private void refreshColors(ViewGroup group){
        for(int i=0;i<group.getChildCount();i++){
            View v=group.getChildAt(i);
            if(v instanceof ViewGroup)refreshColors((ViewGroup)v);
            else if(v instanceof Button)colorButton((Button)v);
            else if(v instanceof TextView)((TextView)v).setTextColor(getColor(R.color.ink));
        }
    }
    private void colorButton(Button button){
        boolean primary=Boolean.TRUE.equals(button.getTag());
        button.setTextColor(getColor(primary?R.color.on_accent:R.color.ink));
        button.setBackground(bg(getColor(primary?R.color.accent:R.color.soft)));
    }
    private final BroadcastReceiver display=new BroadcastReceiver(){
        @Override public void onReceive(Context context,Intent intent){
            if(Intent.ACTION_SCREEN_OFF.equals(intent.getAction())){
                settle();active=false;dismiss();
            }else if(!current.isEmpty()&&apps.group(current)!=Catalog.OPEN&&!locked()){
                prompt(false);
            }
        }
    };
    @Override protected void onServiceConnected(){
        super.onServiceConnected();
        apps=new Catalog(this);
        apps.refresh(this);
        wm=getSystemService(WindowManager.class);
        ComponentName launcher=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).resolveActivity(getPackageManager());
        if(launcher!=null)home=launcher.getPackageName();
        IntentFilter f=new IntentFilter(Intent.ACTION_SCREEN_OFF);
        f.addAction(Intent.ACTION_USER_PRESENT);
        if(Build.VERSION.SDK_INT>=33)registerReceiver(display,f,RECEIVER_NOT_EXPORTED);
        else registerReceiver(display,f);
        connected=true;
    }
    @Override public void onDestroy(){
        if(apps!=null){unregisterReceiver(display);settle();}
        active=false;connected=false;dismiss();h.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
    @Override public void onInterrupt(){settle();active=false;dismiss();current="";}
    private boolean locked(){
        return !getSystemService(PowerManager.class).isInteractive() || getSystemService(KeyguardManager.class).isKeyguardLocked();
    }
    @Override public void onAccessibilityEvent(AccessibilityEvent event){
        if(apps==null || event.getPackageName()==null || event.getEventType()!=AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED)return;
        String pkg=event.getPackageName().toString();
        if(pkg.equals(getPackageName())&&!MainActivity.class.getName().contentEquals(String.valueOf(event.getClassName())))return;
        if(pkg.equals("com.android.systemui")||pkg.equals(current))return;
        if(pkg.equals(home)||pkg.equals(getPackageName())||pkg.equals("com.android.settings")){
            leave();return;
        }
        if(!apps.categories.containsKey(pkg)){
            if(getPackageManager().getLaunchIntentForPackage(pkg)==null)return;
            apps.refresh(this);
        }
        leave();
        current=pkg;
        if(!locked()&&apps.group(pkg)!=Catalog.OPEN)prompt(false);
    }
    private void leave(){
        settle();active=false;dismiss();current="";h.removeCallbacks(tick);
    }
    private int cap(){
        try{return Math.max(0,Math.min(1440,new org.json.JSONObject(apps.prefs.getString("budgets","{}")).optInt(current,0)));}
        catch(org.json.JSONException invalid){return 0;}
    }
    private long available(){
        long shared=apps.prefs.getInt("minutes",60)*60000L-Usage.today(apps.prefs);
        int max=cap();
        return Math.max(0,max==0?shared:Math.min(shared,max*60000L-Usage.appToday(apps.prefs,current)));
    }
    private void settle(){
        if(!active)return;
        long now=SystemClock.elapsedRealtime();
        long elapsed=Math.max(0,Math.min(remaining,now-lastTick));
        remaining-=elapsed;lastTick=now;
        Usage.record(apps.prefs,elapsed,fun,cap()>0?current:null);
    }
    private final Runnable tick=new Runnable(){
        public void run(){
            if(!active)return;
            settle();
            if(locked()){active=false;return;}
            if(remaining<=0 || (fun&&!extra&&available()==0)){
                active=false;prompt(true);return;
            }
            h.postDelayed(this,Math.min(1000,remaining));
        }
    };
    private void start(boolean entertainment,boolean extension){
        if(entertainment&&!extension&&available()==0){limit();return;}
        dismiss();
        fun=entertainment;extra=extension;active=true;
        lastTick=SystemClock.elapsedRealtime();
        remaining=extra?300000L:minutes*60000L;
        if(fun&&!extra)remaining=Math.min(remaining,available());
        h.removeCallbacks(tick);h.postDelayed(tick,Math.min(1000,remaining));
    }
    private void prompt(boolean again){
        boolean mixed=apps.group(current)==Catalog.MIXED;
        if(!mixed&&available()==0){limit();return;}
        frame();
        label("CLOSER    /    "+apps.labels.getOrDefault(current,current),14);
        label(again?"Still here on purpose?":mixed?"What brings you here?":"Take a moment",26);
        label((long)Math.ceil(available()/60000.0)+" entertainment minutes available here today."
            +(mixed?" Faith, work and personal tasks stay free.":" Choose a check-in time."),16);
        LinearLayout times=new LinearLayout(this);
        times.setGravity(Gravity.CENTER);
        card.addView(times);
        Button less=makeButton("−",false),more=makeButton("+",false);
        less.setContentDescription(getString(R.string.shorter_session));
        more.setContentDescription(getString(R.string.longer_session));
        TextView duration=text(getString(R.string.duration_minutes,minutes),18);
        duration.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        duration.setGravity(Gravity.CENTER);
        times.addView(less,dp(60),dp(48));
        times.addView(duration,new LinearLayout.LayoutParams(0,dp(52),1));
        times.addView(more,dp(60),dp(48));
        less.setOnClickListener(v->{minutes=Math.max(1,minutes-(minutes>5?5:1));duration.setText(getString(R.string.duration_minutes,minutes));});
        more.setOnClickListener(v->{minutes=Math.min(180,minutes+(minutes<5?1:5));duration.setText(getString(R.string.duration_minutes,minutes));});
        if(mixed){
            choice("Faith & worship",false,()->start(false,false));
            choice("Study or work",false,()->start(false,false));
            choice("Personal task",false,()->start(false,false));
        }
        choice(mixed?"Entertainment":"Use my allowance",true,()->start(true,false));
        alternatives();show();
    }
    private void limit(){
        frame();label("CLOSER    /    DAILY LIMIT",14);
        label("Time for a pause",26);
        label(cap()>0&&Usage.appToday(apps.prefs,current)>=cap()*60000L?
            "You’ve reached your limit for "+apps.labels.getOrDefault(current,current)+". It resets at midnight.":
            "You’ve used today’s entertainment allowance. It refreshes at midnight.",16);
        int mode=apps.prefs.getInt("mode",1);
        if(mode!=2){
            Button b=choice(getString(R.string.extend_session),false,()->start(true,true));
            if(mode==1){
                b.setEnabled(false);
                h.post(new Runnable(){
                    int n=15;
                    public void run(){
                        if(!b.isAttachedToWindow())return;
                        if(n==0){b.setText(R.string.extend_session);b.setEnabled(true);return;}
                        b.setText(getResources().getQuantityString(R.plurals.pause_seconds,n,n));
                        n--;h.postDelayed(this,1000);
                    }
                });
            }
        }
        alternatives();show();
    }
    private void alternatives(){
        if(!current.isEmpty()&&current.equals(apps.prefs.getString("planApp",""))){
            choice("Read my Bible plan",false,()->{
                leave();
                startActivity(new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("plan",true));
            });
        }
        choice("Read today’s verse",false,()->{
            leave();
            startActivity(new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("daily",true));
        });
        choice("Return home",false,()->{leave();performGlobalAction(GLOBAL_ACTION_HOME);});
    }
    private int dp(int i){return Math.round(i*getResources().getDisplayMetrics().density);}
    private GradientDrawable bg(int color){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(17));return d;
    }
    private TextView text(String value,int size){
        TextView t=new TextView(this);t.setText(value);t.setTextSize(size);t.setTextColor(getColor(R.color.ink));
        if(size>20)t.setTypeface(Typeface.SERIF,Typeface.BOLD);
        t.setPadding(0,dp(5),0,dp(9));return t;
    }
    private void label(String s,int size){card.addView(text(s,size));}
    private Button makeButton(String s,boolean primary){
        Button b=new Button(this);
        b.setText(s);b.setAllCaps(false);b.setTextSize(16);
        b.setTag(primary);colorButton(b);
        return b;
    }
    private Button choice(String title,boolean primary,Runnable handler){
        Button b=makeButton(title,primary);
        b.setOnClickListener(v->handler.run());
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);
        p.topMargin=dp(8);card.addView(b,p);return b;
    }
    private void frame(){
        dismiss();
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xdd152f2c);root.setPadding(dp(16),dp(25),dp(16),dp(25));
        ScrollView scroll=new ScrollView(this);
        card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(bg(getColor(R.color.surface)));card.setPadding(dp(20),dp(22),dp(20),dp(22));
        scroll.addView(card);
        root.addView(scroll,new FrameLayout.LayoutParams(Math.min(dp(410),getResources().getDisplayMetrics().widthPixels-dp(32)),-2,Gravity.CENTER));
        overlay=root;
    }
    private void show(){
        WindowManager.LayoutParams p=new WindowManager.LayoutParams(-1,-1,WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);
        p.setTitle("Closer check-in");wm.addView(overlay,p);
    }
    private void dismiss(){
        if(overlay!=null&&overlay.isAttachedToWindow())wm.removeViewImmediate(overlay);
        overlay=null;
    }
}
