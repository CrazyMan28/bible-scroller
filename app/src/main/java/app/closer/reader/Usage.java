package app.closer.reader;

import android.content.SharedPreferences;
import org.json.JSONObject;
import org.json.JSONException;
import java.time.*;

/** Weekly totals plus today's entertainment use for apps with individual caps. */
final class Usage {
    private static final int DAYS=28;
    private static final String PREFIX="tracked.";
    private static long read(SharedPreferences p,long day,boolean fun){
        String key=PREFIX+day+(fun?".fun":".task");
        long legacy=fun && p.getLong("day",-1)==day?p.getLong("used",0):0;
        return p.getLong(key,legacy);
    }
    static long today(SharedPreferences p){return read(p,LocalDate.now().toEpochDay(),true);}
    static long appToday(SharedPreferences p,String pkg){
        return p.getLong("capDay",-1)==LocalDate.now().toEpochDay()?p.getLong("cap."+pkg,0):0;
    }
    static String appUsage(SharedPreferences p){
        JSONObject result=new JSONObject();
        if(p.getLong("capDay",-1)==LocalDate.now().toEpochDay()){
            for(String key:p.getAll().keySet())if(key.startsWith("cap.")){
                try{result.put(key.substring(4),p.getLong(key,0));}catch(JSONException ignored){}
            }
        }
        return result.toString();
    }
    static void record(SharedPreferences p,long elapsed,boolean fun,String cappedApp){
        if(elapsed<=0)return;
        ZonedDateTime now=ZonedDateTime.now();
        long day=now.toLocalDate().toEpochDay();
        long sinceMidnight=Duration.between(now.toLocalDate().atStartOfDay(now.getZone()),now).toMillis();
        long delta=Math.min(elapsed,sinceMidnight);
        SharedPreferences.Editor edit=p.edit();
        if(p.getLong("capDay",-1)!=day){
            for(String key:p.getAll().keySet())if(key.startsWith("cap."))edit.remove(key);
            edit.putLong("capDay",day);
        }
        if(fun&&cappedApp!=null&&delta>0)
            edit.putLong("cap."+cappedApp,appToday(p,cappedApp)+delta);
        if(p.getLong("trimmed",-1)!=day){
            for(String key:p.getAll().keySet()){
                if(key.startsWith(PREFIX) && Long.parseLong(key.split("[.]")[1])<=day-DAYS)edit.remove(key);
            }
            edit.putLong("trimmed",day);
        }
        String suffix=fun?".fun":".task";
        if(delta>0)edit.putLong(PREFIX+day+suffix,read(p,day,fun)+delta);
        if(elapsed>delta)edit.putLong(PREFIX+(day-1)+suffix,read(p,day-1,fun)+elapsed-delta);
        edit.apply();
    }
    static String report(SharedPreferences p){
        JSONObject result=new JSONObject();
        LocalDate today=LocalDate.now();
        try{
            for(int i=0;i<DAYS;i++){
                LocalDate date=today.minusDays(i);
                long day=date.toEpochDay();
                result.put(date.toString(),new JSONObject().put("fun",read(p,day,true)).put("task",read(p,day,false)));
            }
        }catch(org.json.JSONException e){throw new IllegalStateException(e);}
        return result.toString();
    }
}
