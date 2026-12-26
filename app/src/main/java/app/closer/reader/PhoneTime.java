package app.closer.reader;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.ComponentName;
import android.os.Process;
import java.time.*;
import java.util.*;
import org.json.*;

// Reconstruct a single foreground timeline. Never add overlapping split-screen intervals.
final class PhoneTime {
    static boolean allowed(Context c) {
        return c.getSystemService(AppOpsManager.class).checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,Process.myUid(),c.getPackageName())==AppOpsManager.MODE_ALLOWED;
    }
    static String snapshot(Context c) {
        try {
            if(!allowed(c))return "{}";
            long now=System.currentTimeMillis();
            ZoneId zone=ZoneId.systemDefault();
            LocalDate date=Instant.ofEpochMilli(now).atZone(zone).toLocalDate();
            long[] starts=new long[8];
            for(int i=0;i<8;i++)starts[i]=date.minusDays(7-i).atStartOfDay(zone).toInstant().toEpochMilli();
            UsageEvents stream=c.getSystemService(UsageStatsManager.class).queryEvents(starts[0],now);
            if(stream==null)return "{\"unavailable\":true}";
            UsageEvents.Event event=new UsageEvents.Event();
            ComponentName launcher=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).resolveActivity(c.getPackageManager());
            ForegroundTime time=new ForegroundTime(starts,launcher==null?"":launcher.getPackageName());
            while(stream.hasNextEvent()){
                stream.getNextEvent(event);
                String pkg=event.getPackageName();
                long at=event.getTimeStamp();
                switch(event.getEventType()){
                    case UsageEvents.Event.SCREEN_NON_INTERACTIVE:
                    case UsageEvents.Event.KEYGUARD_SHOWN:
                    case UsageEvents.Event.DEVICE_SHUTDOWN: time.lock(at);break;
                    case UsageEvents.Event.KEYGUARD_HIDDEN:
                    case UsageEvents.Event.SCREEN_INTERACTIVE:
                    case UsageEvents.Event.DEVICE_STARTUP: time.unlock();break;
                    case UsageEvents.Event.MOVE_TO_FOREGROUND: time.open(pkg,at);break;
                    case UsageEvents.Event.MOVE_TO_BACKGROUND: time.close(pkg,at);break;
                }
            }
            time.finish(now);
            JSONObject report=new JSONObject();
            report.put("today",time.days[7]);
            report.put("days",time.recordedDays());
            report.put("average",time.dailyAverage());
            report.put("timeline",new JSONArray(time.days));
            JSONObject rows=new JSONObject();
            for(Map.Entry<String,long[]> item:time.apps.entrySet()){
                long[] durations=item.getValue();
                rows.put(item.getKey(),new JSONArray().put(durations[7]).put(Arrays.stream(durations).sum()));
            }
            return report.put("apps",rows).toString();
        }catch(SecurityException|JSONException|IllegalStateException e){return "{\"unavailable\":true}";}
    }
}
