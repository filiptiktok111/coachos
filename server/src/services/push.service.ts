import webpush from 'web-push';
import dotenv from 'dotenv';
import User from '../models/User';

dotenv.config();

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || '';
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || '';
const mailto = process.env.VAPID_MAILTO || 'mailto:example@yourdomain.com';

if (vapidPublicKey && vapidPrivateKey) {
    webpush.setVapidDetails(
        mailto,
        vapidPublicKey,
        vapidPrivateKey
    );
} else {
    console.warn('⚠️ VAPID keys are not set. Push notifications will not work.');
}

/**
 * Send a push notification to a user
 */
export const sendPushNotification = async (userId: string, payload: { title: string; body: string; data?: any }) => {
    try {
        const user = await User.findById(userId).select('pushSubscriptions');
        if (!user || !user.pushSubscriptions || user.pushSubscriptions.length === 0) {
            return;
        }

        console.log(`📡 Sending push notification to user ${userId} (${user.pushSubscriptions.length} subscriptions)`);

        const notificationPayload = JSON.stringify(payload);

        const pushPromises = user.pushSubscriptions.map(async (subscription, index) => {
            try {
                await webpush.sendNotification(subscription, notificationPayload);
            } catch (error: any) {
                // If subscription is no longer valid, remove it
                if (error.statusCode === 404 || error.statusCode === 410) {
                    console.log(`🗑️ Removing expired push subscription for user ${userId}`);
                    user.pushSubscriptions!.splice(index, 1);
                    await user.save();
                } else {
                    console.error(`❌ Push notification error for subscription ${index}:`, error);
                }
            }
        });

        await Promise.all(pushPromises);
    } catch (error) {
        console.error('Error in sendPushNotification:', error);
    }
};
