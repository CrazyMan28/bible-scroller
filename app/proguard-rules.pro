# The offline reader invokes these methods by name from JavaScript.
-keepclassmembers class app.closer.reader.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
