package app.closer.reader;

import android.content.SharedPreferences;
import org.json.JSONObject;
import java.time.*;

/** Daily totals only. Never record the name of a monitored app or the user's intent. */
final class Usage {
    private static final int DAYS=28;
    private static final String PREFIX="tracked.";
    private static long read(SharedPreferences p,long day,boolean fun){
        String key=PREFIX+day+(fun?".fun":".task");
        long legacy=fun && p.getLong("day",-1)==day?p.getLong("used",0):0;
        return p.getLong(key,legacy);
    }
    static long today(SharedPreferences p){return read(p,LocalDate.now().toEpochDay(),true);}
    static void record(SharedPreferences p,long elapsed,boolean fun){
        if(elapsed<=0)return;
        ZonedDateTime now=ZonedDateTime.now();
        long day=now.toLocalDate().toEpochDay();
        long sinceMidnight=Duration.between(now.toLocalDate().atStartOfDay(now.getZone()),now).toMillis();
        long delta=Math.min(elapsed,sinceMidnight);
        SharedPreferences.Editor edit=p.edit();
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
