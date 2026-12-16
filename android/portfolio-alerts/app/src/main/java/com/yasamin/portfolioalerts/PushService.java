package com.yasamin.portfolioalerts;

import android.content.Context;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import com.google.android.gms.tasks.Tasks;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

public final class PushService extends FirebaseMessagingService {
    static void register(Context context, Consumer<Boolean> result) {
        Context app = context.getApplicationContext();
        new Thread(() -> result.accept(refresh(app)), "alert-registration").start();
    }

    static boolean refresh(Context context) {
        try {
            String token = Tasks.await(FirebaseMessaging.getInstance().getToken(), 25, TimeUnit.SECONDS);
            ApiClient.register(token);
            return true;
        } catch(Exception unavailable) { return false; }
    }

    @Override public void onNewToken(String token) {
        try { ApiClient.register(token); } catch(Exception unavailable) { AlertJobService.schedule(this); }
    }

    @Override public void onMessageReceived(RemoteMessage message) {
        if ("sync".equals(message.getData().get("activity"))) sync(this);
    }

    @Override public void onDeletedMessages() { sync(this); }

    // Push carries no visitor or client data. Both paths share the same cursor.
    static synchronized void sync(Context context) {
        try {
            SecretStore store = new SecretStore(context);
            ApiClient.Poll poll = ApiClient.poll(store.cursor());
            for (ApiClient.Item item : poll.items) NotificationHelper.show(context,item);
            store.cursor(poll.serverTime);
        } catch(Exception unavailable) { /* The periodic job will retry. */ }
    }
}
