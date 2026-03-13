import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Search } from 'lucide-react';
import Header from '../components/Header';
import api from '../services/api';

interface ClientData {
    id: string;
    name: string;
    email: string;
    createdAt: string;
    emailVerified: boolean;
    subscriptionEndDate?: string;
    subscriptionPrice?: number;
    subscriptionCurrency?: string;
    subscriptionStatus?: string;
}

const AdminClientList: React.FC = () => {
    const navigate = useNavigate();
    const [clients, setClients] = useState<ClientData[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        document.title = 'Client List - Coach OS';
        fetchClients();
    }, []);

    const fetchClients = async () => {
        try {
            setLoading(true);
            const response = await api.get('/api/admin/dashboard');
            const users = response.data.users.filter((u: any) => u.role !== 'admin');
            setClients(users);
        } catch (error) {
            console.error('Failed to fetch clients:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredClients = clients.filter(client =>
        client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatDate = (dateStr?: string) => {
        if (!dateStr) return '—';
        return new Date(dateStr).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatPrice = (price?: number, currency?: string) => {
        if (!price) return '—';
        const symbol = currency?.toLowerCase() === 'eur' ? '€' : '$';
        return `${symbol}${price.toFixed(2)}`;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
                <Header />
                <div className="flex-grow flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
            <Header />

            <main className="container mx-auto py-4 md:py-8 px-4 sm:px-6 flex-grow pb-20 md:pb-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate('/admin')}
                            className="p-2 rounded-lg bg-white shadow-sm border border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                            <ArrowLeft className="h-5 w-5 text-gray-600" />
                        </button>
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold text-gray-900">Client List</h1>
                            <p className="text-sm text-gray-500">{clients.length} total clients</p>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="relative w-48 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search clients..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[700px]">
                            <thead>
                                <tr className="bg-gradient-to-r from-blue-500 to-indigo-600">
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">Name</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">Date Joined</th>
                                    <th className="px-4 py-3 text-left text-xs font-semibold text-white uppercase tracking-wider">Subscription Expires</th>
                                    <th className="px-4 py-3 text-center text-xs font-semibold text-white uppercase tracking-wider">Email Verified</th>
                                    <th className="px-4 py-3 text-right text-xs font-semibold text-white uppercase tracking-wider">Renewal Price</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredClients.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                                            {searchQuery ? 'No clients match your search.' : 'No clients found.'}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredClients.map((client, idx) => {
                                        const isExpired = client.subscriptionEndDate
                                            ? new Date(client.subscriptionEndDate) < new Date()
                                            : false;

                                        return (
                                            <tr
                                                key={client.id}
                                                className={`hover:bg-blue-50/50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                                            >
                                                <td className="px-4 py-3">
                                                    <div>
                                                        <div className="font-medium text-gray-900 text-sm">{client.name}</div>
                                                        <div className="text-xs text-gray-500">{client.email}</div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-700">
                                                    {formatDate(client.createdAt)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${isExpired
                                                            ? 'bg-red-100 text-red-700'
                                                            : 'bg-green-100 text-green-700'
                                                        }`}>
                                                        {formatDate(client.subscriptionEndDate)}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    {client.emailVerified ? (
                                                        <CheckCircle className="h-5 w-5 text-green-500 mx-auto" />
                                                    ) : (
                                                        <XCircle className="h-5 w-5 text-red-400 mx-auto" />
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <span className="text-sm font-semibold text-gray-900">
                                                        {formatPrice(client.subscriptionPrice, client.subscriptionCurrency)}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminClientList;
