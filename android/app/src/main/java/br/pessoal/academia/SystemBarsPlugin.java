package br.pessoal.academia;

import android.os.Build;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.util.WebColor;

/** Pinta as barras de status e de navegação com a cor de fundo escolhida no app. */
@CapacitorPlugin(name = "SystemBars")
public class SystemBarsPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        final int color;
        try {
            color = WebColor.parseColor(call.getString("color", ""));
        } catch (IllegalArgumentException e) {
            call.reject("Cor inválida");
            return;
        }
        final boolean light = Boolean.TRUE.equals(call.getBoolean("light", false));
        getActivity().runOnUiThread(() -> {
            // Antes do Android 8 os ícones das barras são sempre brancos: num fundo claro eles sumiriam.
            if (!light || Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Window window = getActivity().getWindow();
                window.setStatusBarColor(color);
                window.setNavigationBarColor(color);
                WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
                bars.setAppearanceLightStatusBars(light);
                bars.setAppearanceLightNavigationBars(light);
            }
            getBridge().getWebView().setBackgroundColor(color);
            call.resolve();
        });
    }
}
