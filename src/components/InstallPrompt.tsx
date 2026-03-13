import { useState, useEffect } from 'react';
import { X, Download, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
    interface WindowEventMap {
        beforeinstallprompt: BeforeInstallPromptEvent;
    }
}

export const InstallPrompt: React.FC = () => {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [showPrompt, setShowPrompt] = useState(false);
    const [isIOS, setIsIOS] = useState(false);
    const [isInstalled, setIsInstalled] = useState(false);

    useEffect(() => {
        // Check if already installed as PWA
        if (window.matchMedia('(display-mode: standalone)').matches) {
            setIsInstalled(true);
            return;
        }

        // Check if iOS (Safari doesn't support beforeinstallprompt)
        const isIOSDevice = /iPhone|iPad|iPod/.test(navigator.userAgent);
        setIsIOS(isIOSDevice);

        // Check if dismissed recently (6 hours)
        const dismissedAt = localStorage.getItem('pwa_install_dismissed');
        if (dismissedAt && Date.now() - parseInt(dismissedAt) < 6 * 60 * 60 * 1000) {
            return;
        }

        // For iOS, show manual instructions after 5 seconds
        if (isIOSDevice) {
            const timer = setTimeout(() => setShowPrompt(true), 5000);
            return () => clearTimeout(timer);
        }

        // For Android/Chrome - listen for install prompt
        const handleBeforeInstall = (e: BeforeInstallPromptEvent) => {
            e.preventDefault();
            setDeferredPrompt(e);
            // Show prompt immediately when available
            setShowPrompt(true);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
        };
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;

        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            setIsInstalled(true);
        }

        setDeferredPrompt(null);
        setShowPrompt(false);
    };

    const handleDismiss = () => {
        setShowPrompt(false);
        localStorage.setItem('pwa_install_dismissed', Date.now().toString());
    };

    if (isInstalled || !showPrompt) {
        return null;
    }

    return (
        <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50 animate-slide-up">
            <button
                onClick={handleDismiss}
                className="absolute top-3 right-3 p-1 text-gray-400 hover:text-gray-600 transition-colors"
            >
                <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                    <Smartphone className="h-7 w-7 text-white" />
                </div>

                <div className="flex-1 pr-6">
                    <h3 className="font-bold text-gray-900 text-lg">Install App</h3>
                    <p className="text-sm text-gray-500 mt-1">
                        {isIOS
                            ? "Tap the share button, then 'Add to Home Screen'"
                            : "Get quick access from your home screen"
                        }
                    </p>

                    {!isIOS && deferredPrompt && (
                        <button
                            onClick={handleInstall}
                            className="mt-3 w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-semibold py-2.5 px-4 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2 shadow-md"
                        >
                            <Download className="h-4 w-4" />
                            Install Now
                        </button>
                    )}

                    {isIOS && (
                        <div className="mt-3 bg-gray-50 rounded-lg p-3 text-xs text-gray-600">
                            <p><strong>1.</strong> Tap <span className="inline-block px-1 py-0.5 bg-gray-200 rounded">Share</span> button</p>
                            <p className="mt-1"><strong>2.</strong> Scroll down and tap <span className="inline-block px-1 py-0.5 bg-gray-200 rounded">Add to Home Screen</span></p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default InstallPrompt;
