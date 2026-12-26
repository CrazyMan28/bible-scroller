package app.closer.reader;

public final class ForegroundTimeTest {
    public static void main(String[] args){
        long[] starts={0,100,200,300,400,500,600,690};
        ForegroundTime t=new ForegroundTime(starts,"launcher");
        t.open("launcher",001);t.open("video",570);t.open("music",580);
        t.close("video",590); // Late pause must not stop the next app.
        t.lock(610);t.open("hidden",620);t.unlock();
        t.open("game",680);t.open("game",692);t.close("game",696);
        t.open("com.android.systemui",698);t.open("reader",700);t.finish(710);
        if(t.apps.size()!=4||t.apps.get("game")[6]!=10||t.apps.get("game")[7]!=6||
           t.apps.get("music")[5]!=20||t.apps.get("music")[6]!=10||t.days[7]!=16||
           t.recordedDays()!=2||t.dailyAverage()!=25)throw new AssertionError("Screen time accounting");
        System.out.println("Foreground switches, locks, midnight, partial days and overlap passed.");
    }
}
