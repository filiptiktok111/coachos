import { Router } from 'express';
import { Request, Response } from 'express';
import SiteSettings from '../models/SiteSettings';
import { authenticateUser, adminRequired } from '../middleware/auth.middleware';

const router = Router();

/**
 * GET /api/settings/subscription-price
 * Public endpoint — returns the current subscription price and promo settings.
 * Used by the Register page and other frontend components.
 */
router.get('/subscription-price', async (req: Request, res: Response) => {
    try {
        const settings = await SiteSettings.getSettings();
        res.json({
            subscriptionPrice: settings.subscriptionPrice,
            subscriptionCurrency: settings.subscriptionCurrency,
            promoEnabled: settings.promoEnabled,
            promoMonths: settings.promoMonths,
            promoPrice: settings.promoPrice,
        });
    } catch (error) {
        console.error('Error fetching subscription price:', error);
        res.status(500).json({ error: 'Failed to fetch subscription price' });
    }
});

/**
 * PUT /api/settings/subscription-price
 * Admin only — updates the global subscription price and promo settings.
 */
router.put('/subscription-price', authenticateUser, adminRequired, async (req: Request, res: Response) => {
    try {
        const { subscriptionPrice, subscriptionCurrency, promoEnabled, promoMonths, promoPrice } = req.body;

        // Validate price
        if (subscriptionPrice === undefined || subscriptionPrice === null) {
            res.status(400).json({ error: 'Subscription price is required' });
            return;
        }

        const price = parseFloat(subscriptionPrice);
        if (isNaN(price) || price < 1.00) {
            res.status(400).json({ error: 'Subscription price must be at least $1.00' });
            return;
        }

        // Validate promo fields if provided
        if (promoEnabled) {
            const pMonths = parseInt(promoMonths);
            const pPrice = parseFloat(promoPrice);
            if (!pMonths || pMonths < 2) {
                res.status(400).json({ error: 'Promo duration must be at least 2 months' });
                return;
            }
            if (isNaN(pPrice) || pPrice < 1.00) {
                res.status(400).json({ error: 'Promo price must be at least $1.00' });
                return;
            }
        }

        const user = req.user as any;
        const settings = await SiteSettings.getSettings();

        settings.subscriptionPrice = price;
        if (subscriptionCurrency) {
            settings.subscriptionCurrency = subscriptionCurrency;
        }

        // Update promo settings
        if (promoEnabled !== undefined) settings.promoEnabled = promoEnabled;
        if (promoMonths !== undefined) settings.promoMonths = parseInt(promoMonths);
        if (promoPrice !== undefined) settings.promoPrice = parseFloat(promoPrice);

        settings.updatedAt = new Date();
        settings.updatedBy = user._id?.toString() || user.id;

        await settings.save();

        console.log(`✅ Subscription settings updated by admin ${user.email}: price=$${price.toFixed(2)}, promo=${settings.promoEnabled ? `${settings.promoMonths}mo/$${settings.promoPrice}` : 'disabled'}`);

        res.json({
            message: 'Subscription settings updated successfully',
            subscriptionPrice: settings.subscriptionPrice,
            subscriptionCurrency: settings.subscriptionCurrency,
            promoEnabled: settings.promoEnabled,
            promoMonths: settings.promoMonths,
            promoPrice: settings.promoPrice,
        });
    } catch (error) {
        console.error('Error updating subscription settings:', error);
        res.status(500).json({ error: 'Failed to update subscription settings' });
    }
});

export default router;
