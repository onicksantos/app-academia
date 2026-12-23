package br.pessoal.academia;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Logger;
import java.io.File;
import java.io.IOException;

/**
 * Conta o descanso fora da tela: o Android congela a página quando o app sai da frente, mas não um serviço
 * em primeiro plano. Mostra a contagem na barra de notificações, vibra e toca o aviso na hora certa.
 * Tudo aqui, inclusive os campos estáticos, é usado só na thread principal.
 */
public class RestTimerService extends Service {

    interface Listener {
        /** ended = acabou sozinho; false = mudou de tempo ou foi pulado. */
        void onRestChanged(boolean ended);
    }

    static Listener listener;
    static boolean appVisible;
    private static RestClock clock;

    private static final String ACTION_ADJUST = "adjust";
    private static final String ACTION_SKIP = "skip";
    private static final String EXTRA_DELTA = "delta";
    private static final String CHANNEL_COUNT = "descanso";
    private static final String CHANNEL_END = "descanso-fim";
    private static final int ID_COUNT = 1;
    private static final int ID_END = 2;
    private static final int PROGRESS_MAX = 1000;
    private static final long[] VIBRATION = { 0, 250, 120, 250 };
    private static final long SILENT_ALERT_MS = 1000;
    private static final long MAX_ALERT_MS = 8000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final AudioManager.OnAudioFocusChangeListener focus = change -> {};
    private PowerManager.WakeLock wakeLock;
    private MediaPlayer player;

    static File soundFile(Context context) {
        return new File(context.getFilesDir(), "rest.wav");
    }

    /** null quando não há descanso contando. */
    static RestClock current() {
        return clock;
    }

    /** Chamar com o app na tela: é o que permite iniciar o serviço. */
    static void start(Context context, long left, long total) {
        clock = new RestClock(SystemClock.elapsedRealtime(), left, total);
        try {
            context.startService(new Intent(context, RestTimerService.class));
        } catch (IllegalStateException e) {
            clock = null;
            throw e;
        }
    }

    static void stop(Context context) {
        clock = null;
        context.stopService(new Intent(context, RestTimerService.class));
    }

    static void clearEndNotification(Context context) {
        NotificationManagerCompat.from(context).cancel(ID_END);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        wakeLock = ContextCompat.getSystemService(this, PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "academia:descanso");
        wakeLock.setReferenceCounted(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = ContextCompat.getSystemService(this, NotificationManager.class);
            manager.createNotificationChannel(channel(CHANNEL_COUNT, "Contagem do descanso", NotificationManager.IMPORTANCE_DEFAULT));
            manager.createNotificationChannel(channel(CHANNEL_END, "Fim do descanso", NotificationManager.IMPORTANCE_HIGH));
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (clock == null || ACTION_SKIP.equals(action)) {
            // Sem relógio e com o aviso tocando é um toque atrasado num botão: deixa o aviso terminar.
            if (clock != null || player == null) {
                clock = null;
                changed(false);
                stopSelf();
            }
            return START_NOT_STICKY;
        }
        if (ACTION_ADJUST.equals(action)) {
            clock.adjust(SystemClock.elapsedRealtime(), intent.getLongExtra(EXTRA_DELTA, 0));
            changed(false);
        }
        stopAlert();
        clearEndNotification(this);
        wakeLock.acquire(clock.left(SystemClock.elapsedRealtime()) + MAX_ALERT_MS + 2000);
        goForeground(ID_COUNT, countNotification());
        scheduleTick();
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        stopAlert();
        wakeLock.release();
        super.onDestroy();
    }

    private void scheduleTick() {
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(this::tick, clock.untilNextLabel(SystemClock.elapsedRealtime()));
    }

    private void tick() {
        if (clock == null) {
            return;
        }
        if (clock.left(SystemClock.elapsedRealtime()) == 0) {
            alert();
            return;
        }
        ContextCompat.getSystemService(this, NotificationManager.class).notify(ID_COUNT, countNotification());
        scheduleTick();
    }

    private void alert() {
        clock = null;
        changed(true);
        // Com o app aberto a própria tela avisa; fora dele, a notificação salta por cima do que estiver aberto.
        if (appVisible) {
            goForeground(ID_COUNT, endNotification(CHANNEL_COUNT));
        } else {
            goForeground(ID_END, endNotification(CHANNEL_END));
        }
        vibrate();
        handler.postDelayed(this::finishAlert, playSound() ? MAX_ALERT_MS : SILENT_ALERT_MS);
    }

    private void finishAlert() {
        if (clock != null) {
            return; // outro descanso acabou de começar
        }
        // A notificação do fim continua lá até ser tocada, mesmo sem o serviço.
        ServiceCompat.stopForeground(this, appVisible ? ServiceCompat.STOP_FOREGROUND_REMOVE : ServiceCompat.STOP_FOREGROUND_DETACH);
        stopSelf();
    }

    private void stopAlert() {
        handler.removeCallbacksAndMessages(null);
        if (player != null) {
            player.release();
            player = null;
            ContextCompat.getSystemService(this, AudioManager.class).abandonAudioFocus(focus);
        }
    }

    /** O arquivo já vem com o som e o volume escolhidos nos Ajustes; sem arquivo, o aviso é só a vibração. */
    private boolean playSound() {
        File file = soundFile(this);
        if (!file.exists()) {
            return false;
        }
        MediaPlayer p = new MediaPlayer();
        player = p;
        try {
            p.setAudioAttributes(
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
            );
            p.setDataSource(file.getPath());
            p.setOnCompletionListener(done -> finishAlert());
            p.prepare();
            // Abaixa a música de outro app enquanto o aviso toca.
            ContextCompat.getSystemService(this, AudioManager.class).requestAudioFocus(focus, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
            p.start();
        } catch (IOException | IllegalStateException e) {
            Logger.error("Não consegui tocar o aviso do descanso", e);
            stopAlert();
            return false;
        }
        return true;
    }

    private void vibrate() {
        Vibrator vibrator = ContextCompat.getSystemService(this, Vibrator.class);
        AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createWaveform(VIBRATION, -1), attrs);
        } else {
            vibrator.vibrate(VIBRATION, -1, attrs);
        }
    }

    private void goForeground(int id, Notification notification) {
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
        try {
            ServiceCompat.startForeground(this, id, notification, type);
        } catch (IllegalStateException e) {
            // O app saiu da tela no mesmo instante e o Android recusou; a contagem segue enquanto ele deixar.
            Logger.error("Descanso sem primeiro plano", e);
        }
    }

    private static void changed(boolean ended) {
        if (listener != null) {
            listener.onRestChanged(ended);
        }
    }

    private Notification countNotification() {
        long now = SystemClock.elapsedRealtime();
        return base(CHANNEL_COUNT)
            .setContentTitle("Descanso " + clock.label(now))
            .setProgress(PROGRESS_MAX, clock.progress(now, PROGRESS_MAX), false)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .addAction(0, "−15 s", action(1, ACTION_ADJUST, -15000))
            .addAction(0, "+15 s", action(2, ACTION_ADJUST, 15000))
            .addAction(0, "Pular", action(3, ACTION_SKIP, 0))
            .build();
    }

    private Notification endNotification(String channel) {
        return base(channel)
            .setContentTitle("Descanso acabou")
            .setContentText("Próxima série!")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setAutoCancel(true)
            .build();
    }

    private NotificationCompat.Builder base(String channel) {
        Intent open = new Intent(this, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        return new NotificationCompat.Builder(this, channel)
            .setSmallIcon(R.drawable.ic_rest)
            .setColor(ContextCompat.getColor(this, R.color.colorAccent))
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }

    private PendingIntent action(int code, String action, long delta) {
        Intent intent = new Intent(this, RestTimerService.class).setAction(action).putExtra(EXTRA_DELTA, delta);
        return PendingIntent.getService(this, code, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @androidx.annotation.RequiresApi(Build.VERSION_CODES.O)
    private static NotificationChannel channel(String id, String name, int importance) {
        // Som e vibração são tocados pelo serviço, com o que foi escolhido no app.
        NotificationChannel channel = new NotificationChannel(id, name, importance);
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setShowBadge(false);
        return channel;
    }
}
