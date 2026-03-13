import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GymMotionGraphics from '../components/GymMotionGraphics';
import Footer from '../components/Footer';
import api from '../services/api';

const VerifyEmail: React.FC = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
    const [message, setMessage] = useState('');

    useEffect(() => {
        const verify = async () => {
            if (!token) {
                setStatus('error');
                setMessage('No verification token found. Please check your email link.');
                return;
            }

            try {
                const response = await api.get(`/api/auth/verify-email/${token}`);
                setStatus('success');
                setMessage(response.data.message);
            } catch (error: any) {
                setStatus('error');
                setMessage(error.response?.data?.message || 'Verification failed. Please try again.');
            }
        };

        verify();
    }, [token]);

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
                        {status === 'loading' && (
                            <div className="text-center">
                                <div className="flex justify-center mb-6">
                                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                                </div>
                                <h2 className="text-xl font-bold text-gray-900 mb-2">Verifying your email...</h2>
                                <p className="text-gray-500">Please wait a moment.</p>
                            </div>
                        )}

                        {status === 'success' && (
                            <div className="text-center">
                                <div className="flex justify-center mb-6">
                                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                                        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900 mb-2">Email Verified!</h2>
                                <p className="text-gray-600 mb-8">{message}</p>
                                <Link
                                    to="/login"
                                    className="w-full inline-flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-300 transform hover:scale-105"
                                >
                                    Go to Login
                                </Link>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="text-center">
                                <div className="flex justify-center mb-6">
                                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </div>
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900 mb-2">Verification Failed</h2>
                                <p className="text-gray-600 mb-8">{message}</p>
                                <div className="space-y-3">
                                    <Link
                                        to="/login"
                                        className="w-full inline-flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-300"
                                    >
                                        Go to Login
                                    </Link>
                                    <Link
                                        to="/register"
                                        className="w-full inline-flex justify-center py-3 px-4 border border-gray-300 rounded-xl shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-200"
                                    >
                                        Register Again
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="relative z-10">
                <Footer />
            </div>
        </div>
    );
};

export default VerifyEmail;
