package bg.morningtraining;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Напомнянията за тренировка. Страницата дава програмата, а телефонът помни само следващото напомняне:
 * щом го покаже, насрочва по-следващото, затова работи и без отваряне на приложението.
 * Извиква се и след рестарт, нова версия и смяна на часа или часовия пояс, когато Android забравя насроченото.
 */
public class Reminders extends BroadcastReceiver {
    private static final String SHOW = "bg.morningtraining.REMIND", CHANNEL = "workout", PLAN = "plan";

    @Override public void onReceive(Context c, Intent i) {
        if (SHOW.equals(i.getAction())) show(c, i.getStringExtra("title"), i.getStringExtra("text"));
        schedule(c);
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("reminders", Context.MODE_PRIVATE); }

    /** Запомня програмата и насрочва; празен текст спира напомнянията. Връща часа на следващото или 0. */
    static long set(Context c, String plan) {
        prefs(c).edit().putString(PLAN, plan).apply();
        return schedule(c);
    }

    private static synchronized long schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(c, Reminders.class).setAction(SHOW);
        long at = 0;
        try {
            String plan = prefs(c).getString(PLAN, "");
            if (!plan.isEmpty()) at = next(new JSONObject(plan), System.currentTimeMillis(), i);
        } catch (JSONException | RuntimeException e) { Log.w("Reminders", e); }
        PendingIntent p = PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(p);
        if (at == 0) return 0;
        // без право за точен час напомнянето пак идва, но Android може да го забави
        try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); }
        catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); }
        return at;
    }

    /** Първото напомняне след now; текстът му се слага в i. */
    private static long next(JSONObject plan, long now, Intent i) throws JSONException {
        String[] time = plan.getString("time").split(":");
        JSONArray week = plan.getJSONArray("week");
        JSONObject only = plan.getJSONObject("only");
        for (int n = 0; n <= 8; n++) {   // осмият ден е нужен, когато тренировката е само веднъж седмично и днешната е минала
            Calendar d = Calendar.getInstance();
            d.setTimeInMillis(now);
            d.add(Calendar.DATE, n);
            d.set(Calendar.HOUR_OF_DAY, Integer.parseInt(time[0]));
            d.set(Calendar.MINUTE, Integer.parseInt(time[1]));
            d.set(Calendar.SECOND, 0);
            d.set(Calendar.MILLISECOND, 0);
            String day = String.format(Locale.ROOT, "%tF", d);
            JSONArray x = only.optJSONArray(day);
            if (x == null) x = week.optJSONArray((d.get(Calendar.DAY_OF_WEEK) + 5) % 7);   // понеделник е 0
            long at = d.getTimeInMillis() - plan.getInt("lead") * 60000L;
            if (x == null || at <= now) continue;
            i.putExtra("title", x.getString(0)).putExtra("text", x.getString(1));
            return at;
        }
        return 0;
    }

    private static NotificationManager manager(Context c) { return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); }

    // Сглобява се с android.jar за API 23, затова по-новите методи се викат по име.
    static boolean allowed(Context c) {
        try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(manager(c)); }
        catch (ReflectiveOperationException e) { return true; }
    }

    private static void show(Context c, String title, String text) {
        try {
            Class<?> channel = Class.forName("android.app.NotificationChannel");
            Object ch = channel.getConstructor(String.class, CharSequence.class, int.class).newInstance(CHANNEL, "Напомняния за тренировка", 4);   // 4 = IMPORTANCE_HIGH: със звук и на екрана
            NotificationManager.class.getMethod("createNotificationChannel", channel).invoke(manager(c), ch);
            Notification.Builder b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, CHANNEL);
            Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            manager(c).notify(1, b.setSmallIcon(R.drawable.bell).setColor(0xff173b52).setContentTitle(title).setContentText(text)
                .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true)
                .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        } catch (ReflectiveOperationException e) { Log.w("Reminders", e); }
    }
}
