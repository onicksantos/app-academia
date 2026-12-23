package br.pessoal.academia;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Salva o backup onde o usuário escolher (Downloads, Drive...). O WebView não baixa arquivos criados na tela. */
@CapacitorPlugin(name = "Backup")
public class BackupPlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        // O Capacitor guarda os dados do pedido no estado da tela enquanto ela está coberta, e o Android derruba
        // o app se esse estado passar de 1 MB. Por isso o texto espera num arquivo, e não no pedido.
        try (OutputStream file = new FileOutputStream(pending())) {
            file.write(call.getString("text", "").getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            call.reject("Não consegui preparar o backup", e);
            return;
        }
        call.getData().remove("text");
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "academia-backup.json"));
        try {
            startActivityForResult(call, intent, "onPlaceChosen");
        } catch (ActivityNotFoundException e) {
            call.reject("Este celular não tem um gerenciador de arquivos", e);
        }
    }

    @ActivityCallback
    private void onPlaceChosen(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Uri uri = result.getData() == null ? null : result.getData().getData();
        JSObject out = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            call.resolve(out.put("saved", false));
            return;
        }
        try (InputStream text = new FileInputStream(pending()); OutputStream file = getContext().getContentResolver().openOutputStream(uri, "wt")) {
            if (file == null) {
                throw new IOException("Não consegui abrir o arquivo");
            }
            byte[] buffer = new byte[8192];
            for (int n; (n = text.read(buffer)) > 0;) {
                file.write(buffer, 0, n);
            }
        } catch (IOException e) {
            call.reject("Não consegui gravar o backup", e);
            return;
        }
        pending().delete();
        call.resolve(out.put("saved", true));
    }

    private File pending() {
        return new File(getContext().getCacheDir(), "backup.json");
    }
}
