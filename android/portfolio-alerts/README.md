# Yasamin Portfolio Alerts

Install the signed private release on the owner's phone, open once and allow notifications. The dashboard registers with Firebase Cloud Messaging. A push wakes the private feed reader a few seconds after an order, payment proof, chat message, contact form or opted-in activity is recorded. Only a sync signal travels through Firebase. A persisted Android job retries registration and catches up periodically. Delivery depends on network, notification permissions, Google Play services and device power settings. Reopen after force-stopping the app.

Build with JDK 17, Android SDK 34 and Gradle 8.9. In ignored local.properties supply mobile.app.key for the alert feed and alerts.app, alerts.sender, alerts.project and alerts.api from the Android Firebase configuration. Run gradle testDebugUnitTest assembleRelease, align and sign with the existing private keystore. Never publish the signed app or its settings. The app key allows reading recent activity and registering one device. Rotate MOBILE_APP_KEY and rebuild if the APK is shared or lost.

The Worker uses FCM_SERVICE_ACCOUNT as a secret containing the JSON credentials of a sender with Firebase Cloud Messaging permissions. Apply migration 0010 before deployment. The current private build supports one registration at a time. New tokens replace older registrations.
