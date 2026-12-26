package app.closer.reader;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.widget.RemoteViews;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

public final class VerseWidget extends AppWidgetProvider {
    static ComponentName name(Context c){return new ComponentName(c,VerseWidget.class);}
    static void update(Context c){
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        int[] ids=manager.getAppWidgetIds(name(c));
        if(ids.length==0)return;
        try(BufferedReader in=new BufferedReader(new InputStreamReader(c.getAssets().open("verses.json"),StandardCharsets.UTF_8))){
            JSONArray list=new JSONArray(in.readLine());
            int idx=(int)Math.floorMod(LocalDate.now().toEpochDay()-4,(long)list.length());
            JSONObject verse=list.getJSONObject(idx);
            Intent open=new Intent(c,MainActivity.class).setAction("app.closer.reader.DAILY")
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("daily",true);
            PendingIntent tap=PendingIntent.getActivity(c,10,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            for(int id:ids){
                RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.verse);
                v.setTextViewText(R.id.passage,verse.getString("text"));
                v.setTextViewText(R.id.reference,verse.getString("label")+"   ·   WEB");
                int height=manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,120);
                v.setInt(R.id.passage,"setMaxLines",Math.max(1,(height-50)/21));
                v.setOnClickPendingIntent(R.id.root,tap);
                manager.updateAppWidget(id,v);
            }
        }catch(IOException|JSONException e){android.util.Log.e("Closer","Cannot load daily verses",e);}
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){update(c);}
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager manager,int id,Bundle options){update(c);}
    @Override public void onReceive(Context c, Intent i){
        super.onReceive(c,i);
        if(Intent.ACTION_DATE_CHANGED.equals(i.getAction()) || Intent.ACTION_TIMEZONE_CHANGED.equals(i.getAction()) ||
           Intent.ACTION_TIME_CHANGED.equals(i.getAction()))update(c);
    }
}
