import React, { useState, useEffect } from 'react';
import { AuthUser } from '../types';
import { getChatContacts } from '../services/chatService';
import { getAdminUsers } from '../services/authService';
import Chat from './Chat';
import { MessageCircle } from 'lucide-react';
import api from '../services/api';

interface UserChatInterfaceProps {
  currentUser: AuthUser;
}

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: string;
}

const UserChatInterface: React.FC<UserChatInterfaceProps> = ({ currentUser }) => {
  const [adminContact, setAdminContact] = useState<{ id: string, name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadAdminContact = async () => {
      try {
        setLoading(true);

        // First, check chat contacts - preferred if we've chatted before
        const contactList = await getChatContacts();
        const adminUserContact = contactList.find(contact => contact.role === 'admin');

        if (adminUserContact) {
          setAdminContact({
            id: adminUserContact._id,
            name: 'Coach'
          });
          setError(null);
          setLoading(false);
          return;
        }

        // If no admin in contacts, get all admin users from API
        try {
          const adminUsers = await getAdminUsers();

          if (adminUsers && adminUsers.length > 0) {
            // Use the first admin user
            setAdminContact({
              id: adminUsers[0].id,
              name: 'Coach'
            });
            setError(null);
          } else {
            // No admins found
            setError('No coach is available at the moment. Please try again later.');
            setAdminContact(null);
          }
        } catch (adminError) {
          console.error('Failed to get admin users:', adminError);
          setError('Unable to connect with a coach. Please try again later.');
          setAdminContact(null);
        }
      } catch (err: any) {
        console.error('Failed to load admin contact:', err);
        setError('Failed to connect to your coach. Please try again later.');
        setAdminContact(null);
      } finally {
        setLoading(false);
      }
    };

    loadAdminContact();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error && !adminContact) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
        {error}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow border border-gray-100">
      <div className="px-6 py-4 border-b">
        <h2 className="text-xl font-bold flex items-center">
          <MessageCircle className="h-6 w-6 mr-2 text-blue-600" />
          Chat with Your Coach
        </h2>
      </div>

      <div className="h-[calc(100vh-320px)] md:h-[calc(100vh-260px)] max-h-[600px] overflow-hidden">
        {adminContact ? (
          <Chat
            currentUser={currentUser}
            otherUser={adminContact}
          />
        ) : (
          <div className="flex justify-center items-center h-full text-gray-500">
            No coach is available at the moment. Please try again later.
          </div>
        )}
      </div>
    </div>
  );
};

export default UserChatInterface; 