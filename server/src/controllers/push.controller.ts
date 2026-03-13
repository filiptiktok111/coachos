import { Request, Response } from 'express';
import User, { IUser } from '../models/User';
import { Types } from 'mongoose';

/**
 * Subscribe to push notifications
 */
export const subscribe = async (req: Request, res: Response): Promise<void> => {
    try {
        const { subscription } = req.body;
        const currentUser = req.user as IUser;

        if (!subscription || !subscription.endpoint) {
            res.status(400).json({ message: 'Valid subscription object is required' });
            return;
        }

        // Find user
        const user = await User.findById(currentUser._id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Add subscription if it doesn't already exist
        user.pushSubscriptions = user.pushSubscriptions || [];

        // Check if endpoint already exists
        const exists = user.pushSubscriptions.some(sub => sub.endpoint === subscription.endpoint);

        if (!exists) {
            user.pushSubscriptions.push(subscription);
            await user.save();
            console.log(`✅ User ${user._id} subscribed to push notifications`);
        }

        res.status(201).json({ message: 'Subscribed successfully' });
    } catch (error) {
        console.error('Push subscribe error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

/**
 * Unsubscribe from push notifications
 */
export const unsubscribe = async (req: Request, res: Response): Promise<void> => {
    try {
        const { endpoint } = req.body;
        const currentUser = req.user as IUser;

        if (!endpoint) {
            res.status(400).json({ message: 'Endpoint is required' });
            return;
        }

        // Find user
        const user = await User.findById(currentUser._id);
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // Remove subscription with matching endpoint
        if (user.pushSubscriptions) {
            const initialLength = user.pushSubscriptions.length;
            user.pushSubscriptions = user.pushSubscriptions.filter(sub => sub.endpoint !== endpoint);

            if (user.pushSubscriptions.length !== initialLength) {
                await user.save();
                console.log(`✅ User ${user._id} unsubscribed from push notifications`);
            }
        }

        res.json({ message: 'Unsubscribed successfully' });
    } catch (error) {
        console.error('Push unsubscribe error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
