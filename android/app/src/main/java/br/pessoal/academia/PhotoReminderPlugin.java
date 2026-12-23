package br.pessoal.academia;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Liga a tela ao PhotoReminder. */
@CapacitorPlugin(name = "PhotoReminder")
public class PhotoReminderPlugin extends Plugin {

    @Override
    public void load() {
        openPhotosIfAsked(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        openPhotosIfAsked(intent);
    }

    @PluginMethod
    public void set(PluginCall call) {
        Long due = call.getLong("due");
        if (due == null) {
            call.reject("Data do lembrete inválida");
            return;
        }
        PhotoReminder.set(getContext(), due);
        call.resolve();
    }

    @PluginMethod
    public void clear(PluginCall call) {
        PhotoReminder.clear(getContext());
        call.resolve();
    }

    /** O app foi aberto pela notificação: guarda o pedido até a tela estar pronta para ouvir. */
    private void openPhotosIfAsked(Intent intent) {
        if (intent != null && intent.getBooleanExtra(PhotoReminder.EXTRA_OPEN_PHOTOS, false)) {
            intent.removeExtra(PhotoReminder.EXTRA_OPEN_PHOTOS); // só vale uma vez
            notifyListeners("open", new JSObject(), true);
        }
    }
}
