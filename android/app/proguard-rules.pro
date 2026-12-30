# Preserve MainActivity and WebView JavaScript interfaces
-keep class app.cs2do.android.MainActivity { *; }
-keep class app.cs2do.android.MainActivity$ThemeBridge { *; }
-keepattributes JavascriptInterface
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
