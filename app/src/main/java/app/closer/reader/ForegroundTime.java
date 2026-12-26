package app.closer.reader;

import java.util.*;

// All values are elapsed milliseconds, split at actual local midnights (including DST).
final class ForegroundTime {
    final Map<String,long[]> apps=new HashMap<>();
    final long[] days=new long[8];
    private final long[] starts;
    private final String home;
    private boolean locked;
    private String current;
    private long from;
    ForegroundTime(long[] starts,String home){this.starts=starts;this.home=home;}
    void lock(long at){finish(at);locked=true;}
    void unlock(){locked=false;}
    void open(String pkg,long at){
        finish(at);
        if(locked||pkg==null||pkg.equals(home)||pkg.equals("com.android.systemui")||pkg.equals("android"))return;
        current=pkg;from=at;
    }
    void close(String pkg,long at){if(current!=null&&current.equals(pkg))finish(at);}
    void finish(long at){
        if(current==null)return;
        long[] totals=apps.computeIfAbsent(current,k->new long[8]);
        for(int i=0;i<8;i++){
            long end=i==7?at:Math.min(at,starts[i+1]);
            long duration=Math.max(0,end-Math.max(from,starts[i]));
            totals[i]+=duration;days[i]+=duration;
        }
        current=null;
    }
    int recordedDays(){int n=0;for(int i=0;i<7;i++)if(days[i]>0)n++;return n;}
    long dailyAverage(){return Arrays.stream(days,0,7).sum()/Math.max(1,recordedDays());}
}
