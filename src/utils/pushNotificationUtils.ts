import api from '../services/api';

const VAPID_PUBLIC_KEY = 'BIqdneY4YU5R1vx5PjuHRQZnvgkyUdlPPX5fixtWrzUCxiAp0-tLNBTChouF7TBhO1J5FfXJWK6cpqc7g2HtpU8';

/**
 * Convert VAPID public key to Uint8Array
 */
function urlBase64ToUint8Array(base64String: string) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

/**
 * Check if push notifications are supported and PWA is likely active
 */
export const isPushSupported = () => {
    return (
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        // Only suggest if installed as PWA or on mobile to avoid bothering web users
        (window.matchMedia('(display-mode: standalone)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent))
    );
};

/**
 * Get current push subscription if it exists
 */
export const getSubscription = async () => {
    if (!('serviceWorker' in navigator)) return null;
    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
};

/**
 * Subscribe user to push notifications
 */
export const subscribeToPush = async () => {
    try {
        const registration = await navigator.serviceWorker.ready;

        // Request permission
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            throw new Error('Permission not granted for notifications');
        }

        // Subscribe
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });

        // Send to server
        await api.post('/api/push/subscribe', { subscription });

        console.log('✅ Successfully subscribed to push notifications');
        return subscription;
    } catch (error) {
        console.error('❌ Failed to subscribe to push notifications:', error);
        throw error;
    }
};

/**
 * Unsubscribe from push notifications
 */
export const unsubscribeFromPush = async () => {
    try {
        const subscription = await getSubscription();
        if (subscription) {
            await subscription.unsubscribe();
            await api.post('/api/push/unsubscribe', { endpoint: subscription.endpoint });
            console.log('✅ Successfully unsubscribed from push notifications');
        }
    } catch (error) {
        console.error('❌ Failed to unsubscribe from push notifications:', error);
        throw error;
    }
};
