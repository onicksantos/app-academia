package br.pessoal.academia;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** Liga a tela ao RestTimerService. */
@CapacitorPlugin(
    name = "RestTimer",
    permissions = @Permission(alias = RestTimerPlugin.NOTIFICATIONS, strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class RestTimerPlugin extends Plugin {

    static final String NOTIFICATIONS = "notifications";

    private final RestTimerService.Listener listener = ended -> notifyListeners("change", state().put("ended", ended));

    @Override
    public void load() {
        RestTimerService.listener = listener;
    }

    @Override
    protected void handleOnStart() {
        RestTimerService.appVisible = true;
        RestTimerService.clearEndNotification(getContext());
    }

    @Override
    protected void handleOnStop() {
        RestTimerService.appVisible = false;
    }

    @Override
    protected void handleOnDestroy() {
        if (RestTimerService.listener == listener) {
            RestTimerService.listener = null;
        }
    }

    /** Começa ou corrige a contagem. left e total em milissegundos. */
    @PluginMethod
    public void start(PluginCall call) {
        Integer left = call.getInt("left");
        Integer total = call.getInt("total");
        if (left == null || total == null) {
            call.reject("Tempo de descanso inválido");
            return;
        }
        getBridge().executeOnMainThread(() -> {
            try {
                RestTimerService.start(getContext(), left, total);
                call.resolve();
            } catch (IllegalStateException e) {
                call.reject("O Android não deixou iniciar o descanso", e);
            }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            RestTimerService.stop(getContext());
            call.resolve();
        });
    }

    @PluginMethod
    public void state(PluginCall call) {
        getBridge().executeOnMainThread(() -> call.resolve(state()));
    }

    /** Guarda o aviso já pronto (WAV em base64, no volume escolhido). Vazio = só vibrar. */
    @PluginMethod
    public void setSound(PluginCall call) {
        File file = RestTimerService.soundFile(getContext());
        String wav = call.getString("wav", "");
        if (wav.isEmpty()) {
            file.delete();
            call.resolve();
            return;
        }
        // Grava ao lado e troca no fim: o serviço nunca encontra um arquivo pela metade.
        File temp = new File(file.getPath() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(temp)) {
            out.write(Base64.decode(wav, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            call.reject("Não consegui guardar o som", e);
            return;
        }
        if (temp.renameTo(file)) {
            call.resolve();
        } else {
            call.reject("Não consegui guardar o som");
        }
    }

    /** Pede a permissão de notificação (Android 13+). Sem ela o aviso toca, mas a contagem não aparece na barra. */
    @PluginMethod
    public void askNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || getPermissionState(NOTIFICATIONS) == PermissionState.GRANTED) {
            call.resolve(state());
        } else {
            requestPermissionForAlias(NOTIFICATIONS, call, "notificationsAnswered");
        }
    }

    @PermissionCallback
    private void notificationsAnswered(PluginCall call) {
        // A contagem reaparece sozinha na barra no próximo segundo.
        call.resolve(state());
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent intent;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        } else {
            intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
        }
        getActivity().startActivity(intent);
        call.resolve();
    }

    /** `end` vai no relógio do celular, o mesmo da tela, para não envelhecer se a página estiver parada. */
    private JSObject state() {
        JSObject out = new JSObject();
        RestClock clock = RestTimerService.current();
        out.put("running", clock != null);
        if (clock != null) {
            out.put("end", System.currentTimeMillis() + clock.left(SystemClock.elapsedRealtime()));
            out.put("total", clock.total());
        }
        out.put("notifications", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        return out;
    }
}
