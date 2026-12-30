package app.cs2do.android

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: LinearLayout
    private lateinit var statusBarScrim: View
    private lateinit var contentContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var offlineView: LinearLayout
    private lateinit var retryButton: Button

    private var hasMainFrameError = false
    private var currentTheme = "classic"

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        setTheme(R.style.Theme_CS2DO)

        setContentView(R.layout.activity_main)

        rootContainer = findViewById(R.id.rootContainer)
        statusBarScrim = findViewById(R.id.statusBarScrim)
        contentContainer = findViewById(R.id.contentContainer)
        webView = findViewById(R.id.webView)
        progressBar = findViewById(R.id.progressBar)
        offlineView = findViewById(R.id.offlineView)
        retryButton = findViewById(R.id.retryButton)

        applyThemeBars("classic")

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { _, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            val scrimParams = statusBarScrim.layoutParams
            if (scrimParams.height != insets.top) {
                scrimParams.height = insets.top
                statusBarScrim.layoutParams = scrimParams
            }
            contentContainer.updatePadding(
                left = insets.left,
                top = 0,
                right = insets.right,
                bottom = insets.bottom
            )
            windowInsets
        }

        configureWebView()
        setupBackNavigation()

        retryButton.setOnClickListener {
            hasMainFrameError = false
            offlineView.visibility = View.GONE
            webView.visibility = View.VISIBLE
            progressBar.progress = 0
            progressBar.visibility = View.VISIBLE

            val currentUrl = webView.url
            if (currentUrl.isNullOrBlank() || currentUrl == "about:blank") {
                webView.loadUrl(HOME_URL)
            } else {
                webView.reload()
            }
        }

        val handledDeepLink = handleAuthDeepLink(intent)
        if (!handledDeepLink) {
            if (savedInstanceState != null) {
                webView.restoreState(savedInstanceState)
            } else {
                webView.loadUrl(HOME_URL)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleAuthDeepLink(intent)
    }

    private fun handleAuthDeepLink(intent: Intent?): Boolean {
        val data = intent?.data ?: return false
        if (data.scheme?.lowercase() != "cs2do" || data.host?.lowercase() != "auth") {
            return false
        }

        // Clear the intent data so it is never replayed on state restoration.
        intent.data = null

        val token = data.getQueryParameter("t")
        val authError = data.getQueryParameter("auth_error")

        when {
            !token.isNullOrBlank() -> {
                webView.loadUrl("$HOME_URL/auth/mobile/session?t=${Uri.encode(token)}")
                return true
            }
            !authError.isNullOrBlank() -> {
                webView.loadUrl("$HOME_URL/?auth_error=${Uri.encode(authError)}")
                return true
            }
            else -> {
                if (webView.url.isNullOrBlank() || webView.url == "about:blank") {
                    webView.loadUrl(HOME_URL)
                    return true
                }
                return false
            }
        }
    }

    private fun applyThemeBars(theme: String) {
        val normalized = if (theme == "cosmos") "cosmos" else "classic"
        currentTheme = normalized

        if (normalized == "cosmos") {
            val cosmosBg = ContextCompat.getColor(this, R.color.cosmos_bg)
            statusBarScrim.setBackgroundColor(cosmosBg)
            rootContainer.setBackgroundColor(cosmosBg)
            webView.setBackgroundColor(cosmosBg)
            enableEdgeToEdge(
                statusBarStyle = SystemBarStyle.dark(cosmosBg),
                navigationBarStyle = SystemBarStyle.dark(cosmosBg)
            )
        } else {
            val maroon = ContextCompat.getColor(this, R.color.classic_maroon)
            val canvas = ContextCompat.getColor(this, R.color.classic_canvas)
            statusBarScrim.setBackgroundColor(maroon)
            rootContainer.setBackgroundColor(canvas)
            webView.setBackgroundColor(canvas)
            enableEdgeToEdge(
                statusBarStyle = SystemBarStyle.dark(maroon),
                navigationBarStyle = SystemBarStyle.light(canvas, canvas)
            )
        }
    }

    private inner class ThemeBridge {
        @JavascriptInterface
        fun onThemeChanged(theme: String) {
            val normalized = if (theme == "cosmos") "cosmos" else "classic"
            runOnUiThread {
                if (!isFinishing && !isDestroyed && normalized != currentTheme) {
                    applyThemeBars(normalized)
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            @Suppress("DEPRECATION")
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            loadWithOverviewMode = true
            useWideViewPort = true
            mediaPlaybackRequiresUserGesture = false
            userAgentString = "$userAgentString $USER_AGENT_SUFFIX"
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.addJavascriptInterface(ThemeBridge(), JS_BRIDGE_NAME)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false
                val host = uri.host?.lowercase()

                if (scheme == "https" && host != null && host in ALLOWED_HOSTS) {
                    if (uri.path == "/auth/google") {
                        val builder = uri.buildUpon()
                        if (uri.getQueryParameter("platform") == null) {
                            builder.appendQueryParameter("platform", "android")
                        }
                        openInCustomTab(builder.build())
                        return true
                    }
                    return false
                }

                if (scheme == "https" && host == "accounts.google.com") {
                    openInCustomTab(uri)
                    return true
                }

                if (scheme in EXTERNAL_SCHEMES) {
                    openExternalUri(uri)
                    return true
                }

                return false
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                hasMainFrameError = false
                offlineView.visibility = View.GONE
                webView.visibility = View.VISIBLE
                progressBar.progress = 10
                progressBar.visibility = View.VISIBLE
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                progressBar.visibility = View.GONE
                if (!hasMainFrameError) {
                    offlineView.visibility = View.GONE
                    webView.visibility = View.VISIBLE
                    view?.evaluateJavascript(THEME_OBSERVER_JS, null)
                }
                CookieManager.getInstance().flush()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (request?.isForMainFrame == true) {
                    hasMainFrameError = true
                    progressBar.visibility = View.GONE
                    webView.visibility = View.GONE
                    offlineView.visibility = View.VISIBLE
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                super.onProgressChanged(view, newProgress)
                if (hasMainFrameError) {
                    progressBar.visibility = View.GONE
                    return
                }
                progressBar.progress = newProgress
                progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
            }
        }
    }

    private fun openInCustomTab(uri: Uri) {
        val toolbarColor = if (currentTheme == "cosmos") {
            ContextCompat.getColor(this, R.color.cosmos_bg)
        } else {
            ContextCompat.getColor(this, R.color.classic_maroon)
        }

        val launched = runCatching {
            val colorParams = CustomTabColorSchemeParams.Builder()
                .setToolbarColor(toolbarColor)
                .build()
            CustomTabsIntent.Builder()
                .setDefaultColorSchemeParams(colorParams)
                .setShowTitle(true)
                .build()
                .launchUrl(this, uri)
        }.isSuccess

        if (!launched) {
            openExternalUri(uri)
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })
    }

    private fun openExternalUri(uri: Uri) {
        runCatching {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onStop() {
        CookieManager.getInstance().flush()
        super.onStop()
    }

    override fun onDestroy() {
        contentContainer.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val HOME_URL = "https://cs2do.vercel.app"
        private const val USER_AGENT_SUFFIX = "CS2DOAndroid/1.0"
        private const val JS_BRIDGE_NAME = "CS2DOAndroid"
        private val ALLOWED_HOSTS = setOf("cs2do.vercel.app")
        private val EXTERNAL_SCHEMES = setOf("http", "https", "mailto", "tel")

        private const val THEME_OBSERVER_JS = """
            (function() {
              try {
                function report() {
                  var t = document.documentElement.dataset.theme || "classic";
                  if (window.CS2DOAndroid && typeof window.CS2DOAndroid.onThemeChanged === "function") {
                    window.CS2DOAndroid.onThemeChanged(t);
                  }
                }
                report();
                if (!window.__cs2doAndroidThemeObserver) {
                  var obs = new MutationObserver(report);
                  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
                  window.__cs2doAndroidThemeObserver = obs;
                }
              } catch (e) {}
            })();
        """
    }
}
