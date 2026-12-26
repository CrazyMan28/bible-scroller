package app.closer.reader;

import android.accessibilityservice.AccessibilityService;
import android.os.*;
import android.view.accessibility.*;
import android.widget.Toast;

/** Separate, optional service. Looks for visible Shorts player IDs in YouTube only. */
public final class ShortsService extends AccessibilityService {
    static volatile boolean connected;
    private static final String YT="com.google.android.youtube";
    private static final String[] PLAYERS={
        "reel_player_page_container","reel_watch_player","reel_player_overlay","reel_watch_fragment_root"
    };
    private final Handler handler=new Handler(Looper.getMainLooper());
    private long lastBack=-5000;
    private boolean pending;
    @Override protected void onServiceConnected(){connected=true;}
    @Override public void onAccessibilityEvent(AccessibilityEvent event){
        if(!YT.contentEquals(String.valueOf(event.getPackageName()))||pending)return;
        pending=true;
        handler.postDelayed(()->{
            pending=false;
            if(SystemClock.uptimeMillis()-lastBack<1400)return;
            AccessibilityNodeInfo root=getRootInActiveWindow();
            if(root==null)return;
            try {
                if(!YT.contentEquals(String.valueOf(root.getPackageName())))return;
                for(String id:PLAYERS){
                    boolean visible=false;
                    for(AccessibilityNodeInfo node:root.findAccessibilityNodeInfosByViewId(YT+":id/"+id)){
                        visible|=node.isVisibleToUser() && YT.contentEquals(String.valueOf(node.getPackageName()));
                        node.recycle();
                    }
                    if(visible){
                        lastBack=SystemClock.uptimeMillis();
                        if(performGlobalAction(GLOBAL_ACTION_BACK))
                            Toast.makeText(this,"Closer paused YouTube Shorts",Toast.LENGTH_SHORT).show();
                        return;
                    }
                }
            } finally {root.recycle();}
        },160);
    }
    @Override public void onInterrupt(){handler.removeCallbacksAndMessages(null);pending=false;}
    @Override public void onDestroy(){connected=false;onInterrupt();super.onDestroy();}
}
