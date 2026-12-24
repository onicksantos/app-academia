package br.pessoal.academia;

import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Logger;
import com.getcapacitor.ProcessedRoute;
import java.io.File;
import java.io.IOException;

public class MainActivity extends BridgeActivity {

    /** Tempo para a tela de uma versão recém-baixada abrir, antes de voltar para a anterior. */
    private static final long TRIAL_MS = 20000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private UpdateStore updates;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SystemBarsPlugin.class);
        registerPlugin(RestTimerPlugin.class);
        registerPlugin(PhotoReminderPlugin.class);
        registerPlugin(BackupPlugin.class);
        registerPlugin(CameraAccessPlugin.class);
        registerPlugin(LiveUpdatePlugin.class);
        try {
            updates = new UpdateStore(new File(getFilesDir(), "updates"), path -> getAssets().open("public/" + path), nativeBuild());
            // Sem versão baixada o app abre direto do APK, sem passar por nada disso.
            if (updates.start()) {
                bridgeBuilder.setRouteProcessor((basePath, path) -> {
                    ProcessedRoute route = new ProcessedRoute();
                    // Sempre arquivo, nunca asset: o servidor do Capacitor guarda essa escolha num campo
                    // compartilhado entre threads, e misturar os dois faria pedidos simultâneos falharem.
                    route.setAsset(false);
                    route.setPath(updates.resolve(path).getPath());
                    return route;
                });
            }
        } catch (IOException | PackageManager.NameNotFoundException e) {
            Logger.error("Atualizações desligadas nesta abertura", e);
        }
        super.onCreate(savedInstanceState);

        if (updates != null && updates.onTrial()) {
            handler.postDelayed(this::undoBrokenUpdate, TRIAL_MS);
        }
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    /** null se o armazenamento de atualizações não pôde ser aberto. */
    UpdateStore getUpdates() {
        return updates;
    }

    private void undoBrokenUpdate() {
        if (!updates.onTrial()) {
            return;
        }
        try {
            updates.rollback();
        } catch (IOException e) {
            Logger.error("Não consegui voltar a versão", e);
            return;
        }
        restart();
    }

    void restart() {
        getBridge().getWebView().clearCache(true);
        recreate();
    }

    private int nativeBuild() throws PackageManager.NameNotFoundException {
        return (int) PackageInfoCompat.getLongVersionCode(getPackageManager().getPackageInfo(getPackageName(), 0));
    }
}
