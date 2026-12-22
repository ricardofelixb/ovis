package sh.ovis.app;

import android.os.Build;
import android.view.View;
import android.view.Window;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.WebViewListener;
import java.util.Set;

/**
 * Keeps the page clear of 3-button navigation and avoids counting the keyboard twice (#3328, #3329).
 * WebView 140 and later give the page its own safe areas. SystemBars also pads DecorView for a docked
 * keyboard, so strip that padding from the insets sent on to WebView. Gesture navigation has no
 * tappable inset to clear. A floating keyboard has no bottom inset on WebView 144 and later.
 */
final class PageWindowInsets {
    private ImeOverlayAnimator animator;
    private int lastPublishedImeDp = -1;

    PageWindowInsets(Window window, Bridge bridge) {
        View decor = window.getDecorView();
        WebView webView = bridge.getWebView();
        View page = (View) webView.getParent();
        int bars = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
        animator = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
            ? new ImeOverlayAnimator(window, webView, imeDp -> lastPublishedImeDp = imeDp)
            : null;
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageStarted(WebView view) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && animator != null) animator.onPageStarted();
            }

            @Override
            public void onPageCommitVisible(WebView view, String url) {
                publishLastIme(view);
            }

            @Override
            public void onPageLoaded(WebView view) {
                publishLastIme(view);
            }
        });
        ViewCompat.setOnApplyWindowInsetsListener(page, (view, insets) -> {
            Insets under = insets.getInsets(bars);
            Insets buttons = insets.getInsets(WindowInsetsCompat.Type.tappableElement());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            boolean overlayActive = isOverlayActive();
            int rawImeBottom = ime.bottom;
            if (overlayActive && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsCompat root = ViewCompat.getRootWindowInsets(decor);
                if (root != null) {
                    rawImeBottom = root.isVisible(WindowInsetsCompat.Type.ime())
                        ? root.getInsets(WindowInsetsCompat.Type.ime()).bottom
                        : 0;
                }
                animator.onInsetsApplied(rawImeBottom);
            }
            PageInsets result = PageInsets.compute(
                under.left, under.right, under.bottom,
                buttons.left, buttons.right, buttons.bottom,
                rawImeBottom, decor.getPaddingBottom()
            );
            view.setPadding(result.clearLeft, 0, result.clearRight, result.clearBottom);
            if (!overlayActive || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && animator.shouldPublishInsets())) {
                int imeDp = PageInsets.imeDp(rawImeBottom, webView.getResources().getDisplayMetrics().density);
                if (imeDp != lastPublishedImeDp) {
                    lastPublishedImeDp = imeDp;
                    sendNativeImeToPage(webView, imeDp, overlayActive);
                }
            }
            if (!result.changesInsets()) return insets;
            WindowInsetsCompat.Builder out = new WindowInsetsCompat.Builder(insets);
            if (result.clearsBars()) {
                out.setInsets(bars, Insets.subtract(under, Insets.of(result.clearLeft, 0, result.clearRight, result.clearBottom)));
            }
            if (result.stripIme) {
                out.setInsets(WindowInsetsCompat.Type.ime(), Insets.of(ime.left, ime.top, ime.right, result.remainingImeBottom));
                if (result.remainingImeBottom == 0) out.setVisible(WindowInsetsCompat.Type.ime(), false);
            }
            return out.build();
        });
    }

    void attachBridge(Set<String> origins) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && animator != null) animator.attachBridge(origins);
    }

    void destroy() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && animator != null) {
            animator.destroy();
            animator = null;
        }
    }

    private boolean isOverlayActive() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && animator != null && animator.isPageOptedIn();
    }

    private void publishLastIme(WebView view) {
        if (lastPublishedImeDp >= 0) sendNativeImeToPage(view, lastPublishedImeDp, isOverlayActive());
    }

    private static void sendNativeImeToPage(WebView webView, int imeDp, boolean overlayIme) {
        webView.evaluateJavascript(
            "window.__ovisNativeImeOverlay=" + (overlayIme ? "true" : "false")
                + ";document.documentElement.toggleAttribute('data-ime-overlay'," + (overlayIme ? "true" : "false") + ")"
                + ";window.__ovisNativeIme=" + imeDp
                + ";window.dispatchEvent(new CustomEvent('ovis-native-ime',{detail:" + imeDp + "}));",
            null
        );
    }
}
