package br.pessoal.academia;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Leitor de código de barras. A imagem vem do próprio WebView, que pede a permissão; depois de duas recusas o Android
 * não pergunta mais, e só dá para liberar nos ajustes do app. A tela também usa este plugin para saber que o APK já
 * declara a câmera.
 */
@CapacitorPlugin(name = "CameraAccess")
public class CameraAccessPlugin extends Plugin {

    @PluginMethod
    public void settings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null)));
        call.resolve();
    }
}
