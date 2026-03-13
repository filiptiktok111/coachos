import { Router } from 'express';
import { register, login, getCurrentUser, verifyEmail, resendVerification } from '../controllers/auth.controller';
import { authenticateUser } from '../middleware/auth.middleware';

const router = Router();

// Public routes
router.post('/register', register);
router.post('/login', login);
router.get('/verify-email/:token', verifyEmail);
router.post('/resend-verification', resendVerification);

// Verify admin code (public - used during registration)
router.post('/verify-admin-code', (req, res) => {
    const { adminCode } = req.body;
    if (adminCode && process.env.ADMIN_SECRET && adminCode === process.env.ADMIN_SECRET) {
        res.json({ valid: true });
    } else {
        res.status(401).json({ valid: false, message: 'Invalid admin code' });
    }
});

// Protected routes
router.get('/me', authenticateUser, getCurrentUser);

export default router; 