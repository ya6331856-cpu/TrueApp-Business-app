package com.trueappbusiness.app;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;

import androidx.webkit.WebViewAssetLoader;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private String pendingAuthCallback;
    private static final int FILE_CHOOSER_REQUEST_CODE = 501;
    private ValueCallback<Uri[]> fileChooserCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        pendingAuthCallback = getTrueAppCallback(getIntent());

        getWindow().setStatusBarColor(Color.rgb(20, 20, 20));
        getWindow().setNavigationBarColor(Color.rgb(20, 20, 20));
        getWindow().getDecorView().setSystemUiVisibility(0);

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(250, 248, 245));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileChooserCallback != null) {
                    fileChooserCallback.onReceiveValue(null);
                }
                fileChooserCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST_CODE);
                    return true;
                } catch (ActivityNotFoundException | IllegalArgumentException error) {
                    fileChooserCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                dispatchPendingAuthCallback();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("appassets.androidplatform.net".equalsIgnoreCase(uri.getHost())) {
                    return false;
                }
                if ("trueappbusiness".equalsIgnoreCase(uri.getScheme())) {
                    pendingAuthCallback = getTrueAppCallback(uri);
                    dispatchPendingAuthCallback();
                    return true;
                }
                String scheme = uri.getScheme();
                if ("https".equalsIgnoreCase(scheme) || "mailto".equalsIgnoreCase(scheme)
                        || "tel".equalsIgnoreCase(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) { }
                    return true;
                }
                return true;
            }
        });

        setContentView(webView);
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/Main.dc.html");
    }

    private String getTrueAppCallback(Intent intent) {
        if (intent == null) return null;
        return getTrueAppCallback(intent.getData());
    }

    private String getTrueAppCallback(Uri uri) {
        if (uri == null) return null;
        if (!"trueappbusiness".equalsIgnoreCase(uri.getScheme())) return null;
        if (!"auth".equalsIgnoreCase(uri.getHost())) return null;
        if (!"/callback".equalsIgnoreCase(uri.getPath())) return null;
        return uri.toString();
    }

    private void dispatchPendingAuthCallback() {
        if (webView == null || pendingAuthCallback == null) return;
        final String callback = pendingAuthCallback;
        pendingAuthCallback = null;
        final String quoted = JSONObject.quote(callback);
        final String javascript =
                "(function(){var callbackUrl=" + quoted + ";var tries=0;" +
                "function deliver(){if(window.handleTrueAppOAuthCallback){" +
                "window.handleTrueAppOAuthCallback(callbackUrl);return;}" +
                "if(tries++<50){setTimeout(deliver,100);}}deliver();})();";
        webView.evaluateJavascript(javascript, null);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST_CODE) {
            if (fileChooserCallback != null) {
                fileChooserCallback.onReceiveValue(
                        WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                fileChooserCallback = null;
            }
            super.onActivityResult(requestCode, resultCode, data);
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String callback = getTrueAppCallback(intent);
        if (callback != null) {
            pendingAuthCallback = callback;
            dispatchPendingAuthCallback();
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
