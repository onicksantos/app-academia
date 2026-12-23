package br.pessoal.academia;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Liga a tela ao UpdateStore: confirmar que abriu, procurar versão nova e trocar para ela. */
@CapacitorPlugin(name = "LiveUpdate")
public class LiveUpdatePlugin extends Plugin {

    /** Endereço fixo no APK: a tela não escolhe de onde o app se atualiza. */
    private static final String SITE = "https://onicksantos.github.io/app-academia/";

    private static final ExecutorService WORKER = Executors.newSingleThreadExecutor();

    private UpdateStore store() {
        return ((MainActivity) getActivity()).getUpdates();
    }

    /** A tela abriu. Devolve a versão já baixada que espera para entrar, se houver. */
    @PluginMethod
    public void ready(PluginCall call) {
        UpdateStore store = store();
        JSObject out = new JSObject();
        if (store != null) {
            store.confirm();
            String pending = store.pendingVersion();
            if (pending != null) {
                out.put("pending", pending);
            }
        }
        call.resolve(out);
    }

    @PluginMethod
    public void check(PluginCall call) {
        UpdateStore store = store();
        if (store == null) {
            call.reject("Atualização automática indisponível");
            return;
        }
        WORKER.execute(() -> {
            try {
                UpdateStore.Result r = store.check(SITE);
                JSObject out = new JSObject();
                out.put("state", r.state.name());
                out.put("version", r.version);
                call.resolve(out);
            } catch (IOException e) {
                call.reject(e.getMessage(), e);
            }
        });
    }

    /** Reabre o app já na versão baixada. */
    @PluginMethod
    public void apply(PluginCall call) {
        call.resolve();
        getActivity().runOnUiThread(() -> ((MainActivity) getActivity()).restart());
    }
}
