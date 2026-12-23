package br.pessoal.academia;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

/**
 * Lembra da foto de progresso com o app fechado. O Android esquece os alarmes ao reiniciar o celular e ao
 * atualizar o app, por isso a data fica guardada e o alarme é armado de novo nesses dois momentos.
 */
public class PhotoReminder extends BroadcastReceiver {

    static final String EXTRA_OPEN_PHOTOS = "abrir-fotos";

    private static final String ACTION_FIRE = "br.pessoal.academia.FOTO";
    private static final String CHANNEL = "foto";
    private static final int ID = 3;
    private static final String DUE = "due";
    private static final String NEXT = "next";

    /** due: quando vence a próxima foto. Se já venceu, o app aberto mostra o cartão e o aviso fica para o ciclo seguinte. */
    static void set(Context context, long due) {
        NotificationManagerCompat.from(context).cancel(ID);
        arm(context, due, ReminderDates.next(due, System.currentTimeMillis()));
    }

    static void clear(Context context) {
        NotificationManagerCompat.from(context).cancel(ID);
        prefs(context).edit().clear().apply();
        alarms(context).cancel(fireIntent(context));
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences prefs = prefs(context);
        if (!prefs.contains(NEXT)) {
            return;
        }
        long due = prefs.getLong(DUE, 0);
        if (ACTION_FIRE.equals(intent.getAction())) {
            show(context);
            arm(context, due, ReminderDates.next(due, System.currentTimeMillis()));
        } else {
            // Celular ligado ou app atualizado. Se o aviso venceu nesse meio-tempo, ele dispara agora.
            arm(context, due, prefs.getLong(NEXT, 0));
        }
    }

    private static void arm(Context context, long due, long next) {
        prefs(context).edit().putLong(DUE, due).putLong(NEXT, next).apply();
        // Sem hora exata: não precisa de permissão especial e alguns minutos não fazem diferença aqui.
        alarms(context).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, fireIntent(context));
    }

    private static void show(Context context) {
        NotificationManager manager = ContextCompat.getSystemService(context, NotificationManager.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Foto de progresso", NotificationManager.IMPORTANCE_DEFAULT));
        }
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(EXTRA_OPEN_PHOTOS, true);
        manager.notify(
            ID,
            new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_photo)
                .setContentTitle("Hora da foto de progresso")
                .setContentText("Já faz 15 dias ou mais. Tire uma foto e adicione na aba Peso.")
                .setContentIntent(PendingIntent.getActivity(context, ID, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                .setAutoCancel(true)
                .build()
        );
    }

    private static PendingIntent fireIntent(Context context) {
        Intent fire = new Intent(context, PhotoReminder.class).setAction(ACTION_FIRE);
        return PendingIntent.getBroadcast(context, ID, fire, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static AlarmManager alarms(Context context) {
        return ContextCompat.getSystemService(context, AlarmManager.class);
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("foto", Context.MODE_PRIVATE);
    }
}
