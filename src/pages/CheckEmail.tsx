import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GymMotionGraphics from '../components/GymMotionGraphics';
import Footer from '../components/Footer';
import api from '../services/api';

const CheckEmail: React.FC = () => {
    const [searchParams] = useSearchParams();
    const email = searchParams.get('email') || '';
    const [resending, setResending] = useState(false);
    const [resendMessage, setResendMessage] = useState('');

    const handleResend = async () => {
        if (!email) return;
        setResending(true);
        setResendMessage('');
        try {
            await api.post('/api/auth/resend-verification', { email });
            setResendMessage('Verification email sent! Check your inbox.');
        } catch (error: any) {
            setResendMessage(error.response?.data?.message || 'Failed to resend. Please try again.');
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col relative bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
            <GymMotionGraphics />
            <div className="absolute inset-0 bg-gradient-to-t from-blue-900/20 via-transparent to-blue-600/20"></div>

            <div className="flex-grow flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative z-10">
                <div className="sm:mx-auto sm:w-full sm:max-w-md">
                    <div className="flex justify-center">
                        <img src="/icons/logo.png" alt="Coach OS Logo" className="h-20 w-auto drop-shadow-lg" loading="lazy" />
                    </div>

                    <div className="mt-8 bg-white/95 backdrop-blur-lg py-10 px-6 shadow-2xl sm:rounded-2xl sm:px-12 border border-white/20">
                        {/* Email icon */}
                        <div className="flex justify-center mb-6">
                            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                            </div>
                        </div>

                        <h2 className="text-center text-2xl font-bold text-gray-900 mb-2">
                            Check your email
                        </h2>
                        <p className="text-center text-gray-600 mb-6">
                            We've sent a verification link to{' '}
                            <span className="font-semibold text-gray-900">{email}</span>
                        </p>
                        <p className="text-center text-sm text-gray-500 mb-8">
                            Click the link in the email to verify your account. The link expires in 24 hours.
                        </p>

                        {resendMessage && (
                            <div className={`mb-4 px-4 py-3 rounded-lg text-sm text-center ${resendMessage.includes('sent')
                                    ? 'bg-green-50 text-green-700 border border-green-200'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                }`}>
                                {resendMessage}
                            </div>
                        )}

                        <button
                            onClick={handleResend}
                            disabled={resending}
                            className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-xl shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition duration-200 mb-4"
                        >
                            {resending ? 'Sending...' : 'Resend verification email'}
                        </button>

                        <div className="text-center">
                            <Link
                                to="/login"
                                className="text-sm font-medium text-blue-600 hover:text-blue-500 transition-colors"
                            >
                                ← Back to login
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            <div className="relative z-10">
                <Footer />
            </div>
        </div>
    );
};

export default CheckEmail;
