package app.closer.reader;

import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import java.util.*;
import org.json.*;

final class Catalog {
    static final int OPEN=0, MIXED=1, FUN=2;
    final Map<String, Integer> categories = new HashMap<>();
    final Map<String, String> labels = new HashMap<>();
    final SharedPreferences prefs;
    private JSONObject overrides;
    private String cached;

    Catalog(Context ctx) {
        prefs=ctx.getSharedPreferences("limits", Context.MODE_PRIVATE);
    }

    void refresh(Context ctx) {
        PackageManager pm=ctx.getPackageManager();
        Set<String> browsers=new HashSet<>();
        Intent web=new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.org/")).addCategory(Intent.CATEGORY_BROWSABLE);
        for(ResolveInfo item: pm.queryIntentActivities(web, PackageManager.MATCH_DEFAULT_ONLY))
            browsers.add(item.activityInfo.packageName);
        Intent launcher=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        labels.clear();
        categories.clear();
        for(ResolveInfo item:pm.queryIntentActivities(launcher,0)){
            ApplicationInfo info=item.activityInfo.applicationInfo;
            String pkg=info.packageName;
            if(pkg.equals(ctx.getPackageName()))continue;
            labels.put(pkg,item.loadLabel(pm).toString());
            int category=OPEN;
            if(info.category==ApplicationInfo.CATEGORY_GAME || info.category==ApplicationInfo.CATEGORY_SOCIAL ||
              pkg.matches(".*(instagram|facebook.katana|musically|tiktok|snapchat|reddit|twitter|pinterest).*"))
                category=FUN;
            if(browsers.contains(pkg) || pkg.matches(".*(youtube|browser|chrome|firefox|microsoft.emmx|brave|com.openai.chatgpt).*"))
                category=MIXED;
            if(pkg.matches(".*(messag|whatsapp|telegram|signal|messenger|facebook.orca|dialer|contacts|maps|settings|launcher|incallui|mms).*"))
                category=OPEN;
            categories.put(pkg,category);
        }
    }

    int group(String pkg) {
        String raw=prefs.getString("overrides","{}");
        if(!raw.equals(cached)) {
            try {overrides=new JSONObject(raw);}catch(JSONException ex){overrides=new JSONObject();}
            cached=raw;
        }
        return overrides.optInt(pkg,categories.getOrDefault(pkg,OPEN));
    }

    String asJson(){
        JSONArray entries=new JSONArray();
        List<String> ids=new ArrayList<>(labels.keySet());
        ids.sort(Comparator.comparing(labels::get,String.CASE_INSENSITIVE_ORDER));
        for(String id:ids){
            try {entries.put(new JSONObject().put("name",labels.get(id)).put("category",categories.get(id)).put("id",id));}
            catch(JSONException ex){throw new IllegalStateException(ex);}
        }
        return entries.toString();
    }
    String icon(Context context,String pkg){
        if(!labels.containsKey(pkg))return "";
        try{
            android.graphics.drawable.Drawable icon=context.getPackageManager().getApplicationIcon(pkg);
            android.graphics.Bitmap bitmap=android.graphics.Bitmap.createBitmap(96,96,android.graphics.Bitmap.Config.ARGB_8888);
            icon.setBounds(0,0,96,96);
            icon.draw(new android.graphics.Canvas(bitmap));
            java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG,100,bytes);
            return android.util.Base64.encodeToString(bytes.toByteArray(),android.util.Base64.NO_WRAP);
        }catch(PackageManager.NameNotFoundException|RuntimeException e){return "";}
    }
}
