import mongoose, { Schema, Document } from 'mongoose';

export interface ISiteSettings extends Document {
    subscriptionPrice: number;
    subscriptionCurrency: string;
    promoEnabled: boolean;
    promoMonths: number;
    promoPrice: number;
    updatedAt: Date;
    updatedBy?: string;
}

const SiteSettingsSchema = new Schema<ISiteSettings>({
    subscriptionPrice: { type: Number, required: true, default: 115.00 },
    subscriptionCurrency: { type: String, required: true, default: 'usd' },
    promoEnabled: { type: Boolean, default: false },
    promoMonths: { type: Number, default: 3 },
    promoPrice: { type: Number, default: 300.00 },
    updatedAt: { type: Date, default: Date.now },
    updatedBy: { type: String, default: null },
});

/**
 * Get the singleton site settings document.
 * Creates one with defaults if none exists.
 */
SiteSettingsSchema.statics.getSettings = async function (): Promise<ISiteSettings> {
    let settings = await this.findOne();
    if (!settings) {
        settings = await this.create({
            subscriptionPrice: 115.00,
            subscriptionCurrency: 'usd',
            promoEnabled: false,
            promoMonths: 3,
            promoPrice: 300.00,
        });
        console.log('📋 Created default site settings');
    }
    return settings;
};

interface SiteSettingsModel extends mongoose.Model<ISiteSettings> {
    getSettings(): Promise<ISiteSettings>;
}

export default mongoose.model<ISiteSettings, SiteSettingsModel>('SiteSettings', SiteSettingsSchema);
