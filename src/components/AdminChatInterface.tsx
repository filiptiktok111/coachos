import React, { useState, useEffect, useRef } from 'react';
import { AuthUser, ChatContact } from '../types';
import { getChatContacts } from '../services/chatService';
import { useWebSocket } from '../context/WebSocketContext';
import ChatContactList from './ChatContactList';
import Chat from './Chat';
import { MessageCircle, Users, ArrowLeft, Menu } from 'lucide-react';

interface AdminChatInterfaceProps {
  currentUser: AuthUser;
  initialSelectedUser?: AuthUser | null;  // Pre-select a user when opening from UserCard Message button
}

const AdminChatInterface: React.FC<AdminChatInterfaceProps> = ({ currentUser, initialSelectedUser }) => {
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [selectedContact, setSelectedContact] = useState<ChatContact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);

  // 📱 Mobile state management
  const [isMobileContactsOpen, setIsMobileContactsOpen] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);

  // 🚀 WebSocket integration
  const webSocketContext = useWebSocket();

  // 💾 Caching
  const contactsCacheRef = useRef<{ data: ChatContact[]; timestamp: number } | null>(null);
  const CACHE_DURATION = 30000; // 30 seconds

  // Check if we're in mobile view
  useEffect(() => {
    const checkMobile = () => {
      const wasMobile = isMobileView;
      const nowMobile = window.innerWidth < 768;
      setIsMobileView(nowMobile);

      // 📱 MOBILE UX IMPROVEMENT: Auto-open contacts when switching to mobile and no contact selected
      if (!wasMobile && nowMobile && !selectedContact) {
        setIsMobileContactsOpen(true);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [isMobileView, selectedContact]);

  // 📱 MOBILE UX IMPROVEMENT: Auto-open contacts panel on mobile when no contact is selected
  useEffect(() => {
    if (isMobileView && !selectedContact && contacts.length > 0 && hasInitiallyLoaded) {
      setIsMobileContactsOpen(true);
    }
  }, [isMobileView, selectedContact, contacts.length, hasInitiallyLoaded]);

  // 🚀 OPTIMIZED: Load contacts with caching and smart updates
  const loadContacts = async (forceRefresh = false) => {
    try {
      // Check cache first (unless forced refresh)
      if (!forceRefresh && contactsCacheRef.current) {
        const { data, timestamp } = contactsCacheRef.current;
        const isExpired = Date.now() - timestamp > CACHE_DURATION;

        if (!isExpired) {
          console.log('📦 AdminChat: Using cached contacts');
          setContacts(data);
          setError(null);
          return data;
        }
      }

      console.log('🔄 AdminChat: Fetching fresh contacts');
      setLoading(true);
      const contactList = await getChatContacts();

      // Filter out admin users from contacts
      const clientContacts = contactList.filter(contact => contact.role === 'user');

      // Update cache
      contactsCacheRef.current = {
        data: clientContacts,
        timestamp: Date.now()
      };

      setContacts(clientContacts);

      // Only auto-select contact on initial load
      if (!hasInitiallyLoaded && clientContacts.length > 0 && !selectedContact) {
        const contactWithUnread = clientContacts.find(c => c.unreadCount > 0);
        setSelectedContact(contactWithUnread || clientContacts[0]);
        console.log('🎯 AdminChat: Auto-selected initial contact:', (contactWithUnread || clientContacts[0]).name);
        setHasInitiallyLoaded(true);
      } else if (hasInitiallyLoaded && selectedContact) {
        // Verify the selected contact still exists and update its data
        const updatedContact = clientContacts.find(c => c._id === selectedContact._id);
        if (updatedContact) {
          setSelectedContact(updatedContact);
        } else if (clientContacts.length > 0) {
          // If selected contact no longer exists, select the first available one
          setSelectedContact(clientContacts[0]);
          console.log('🔄 AdminChat: Selected contact no longer exists, switching to:', clientContacts[0].name);
        }
      }

      setError(null);
      return clientContacts;
    } catch (err: any) {
      console.error('❌ AdminChat: Failed to load contacts:', err);
      setError('Failed to load contacts. Please try again.');
      return [];
    } finally {
      setLoading(false);
    }
  };

  // 🚀 OPTIMIZED: WebSocket event handlers instead of polling
  useEffect(() => {
    if (!webSocketContext) {
      console.error('❌ AdminChat: WebSocket context not available');
      return;
    }

    const {
      onContactUpdate,
      offContactUpdate,
      onMessagesRead,
      offMessagesRead
    } = webSocketContext;

    // Handle contact updates
    const handleContactUpdate = () => {
      console.log('👥 AdminChat: Contact update received');
      loadContacts(true); // Force refresh for contact changes
    };

    // Handle messages read - update unread counts
    const handleMessagesRead = (data: { recipientId: string }) => {
      console.log('📖 AdminChat: Messages read event received');
      loadContacts(true); // Force refresh to update unread counts
    };

    // Register WebSocket listeners (removed new_message to prevent interference)
    try {
      if (onContactUpdate) onContactUpdate(handleContactUpdate);
      if (onMessagesRead) onMessagesRead(handleMessagesRead);
      console.log('✅ AdminChat: WebSocket listeners registered');
    } catch (error) {
      console.error('❌ AdminChat: Error registering WebSocket listeners:', error);
    }

    return () => {
      try {
        if (offContactUpdate) offContactUpdate();
        if (offMessagesRead) offMessagesRead();
        console.log('🧹 AdminChat: WebSocket listeners cleaned up');
      } catch (error) {
        console.error('❌ AdminChat: Error cleaning up WebSocket listeners:', error);
      }
    };
  }, [webSocketContext, hasInitiallyLoaded, selectedContact]);

  // 🚀 OPTIMIZED: Initial load only, no more polling
  useEffect(() => {
    loadContacts(true);
  }, []);

  // 🎯 Handle initialSelectedUser: When admin clicks Message on UserCard, find and select that contact
  useEffect(() => {
    if (initialSelectedUser && contacts.length > 0) {
      console.log('🎯 AdminChat: Received initialSelectedUser:', initialSelectedUser.name);

      // Find the contact in the list
      const matchingContact = contacts.find(c => c._id === initialSelectedUser.id);

      if (matchingContact) {
        console.log('✅ AdminChat: Found matching contact, selecting:', matchingContact.name);
        setSelectedContact(matchingContact);
        setHasInitiallyLoaded(true);

        // Close mobile contacts panel if open
        if (isMobileView) {
          setIsMobileContactsOpen(false);
        }
      } else {
        // Contact not in list yet (new user with no messages), create a temporary contact
        console.log('⚠️ AdminChat: Contact not found in list, creating temporary contact');
        const tempContact: ChatContact = {
          _id: initialSelectedUser.id,
          name: initialSelectedUser.name,
          email: initialSelectedUser.email,
          role: initialSelectedUser.role,
          aiGroup: initialSelectedUser.aiGroup,
          unreadCount: 0
        };
        setSelectedContact(tempContact);
        setHasInitiallyLoaded(true);

        // Close mobile contacts panel if open
        if (isMobileView) {
          setIsMobileContactsOpen(false);
        }

        // Force refresh contacts to get updated list
        loadContacts(true);
      }
    }
  }, [initialSelectedUser, contacts, isMobileView]);


  const handleSelectContact = (contact: ChatContact) => {
    console.log('👤 AdminChat: Manually selected contact:', contact.name);
    setSelectedContact(contact);

    // 📱 Close mobile contacts panel when contact is selected
    if (isMobileView) {
      setIsMobileContactsOpen(false);
    }
  };

  // 🚀 OPTIMIZED: Minimal refresh after new message (WebSocket handles most updates)
  const handleNewMessage = () => {
    console.log('💬 AdminChat: New message sent, minimal refresh');
    // Only refresh if we don't have recent cached data
    if (!contactsCacheRef.current || Date.now() - contactsCacheRef.current.timestamp > 5000) {
      loadContacts(true);
    }
  };

  if (loading && contacts.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
        {error}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow border border-gray-100">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold flex items-center">
            <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 mr-2 text-blue-600" />
            <span className="hidden sm:inline">Client Messaging</span>
            <span className="sm:hidden">Messages</span>
          </h2>

          {/* Mobile: Show selected contact and menu button */}
          {isMobileView && selectedContact && (
            <div className="flex items-center gap-2">
              <div className="text-sm font-medium text-gray-700 truncate max-w-32">
                {selectedContact.name}
              </div>
              <button
                onClick={() => setIsMobileContactsOpen(true)}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <Users className="h-4 w-4 text-gray-600" />
              </button>
            </div>
          )}

          {/* Mobile: Show contacts button when no contact selected */}
          {isMobileView && !selectedContact && (
            <button
              onClick={() => setIsMobileContactsOpen(true)}
              className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <Users className="h-4 w-4" />
              Contacts
            </button>
          )}
        </div>
      </div>

      {contacts.length === 0 ? (
        <div className="p-6 sm:p-8 text-center text-gray-500">
          <MessageCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p className="font-medium">No clients to chat with yet</p>
          <p className="text-sm mt-2">When clients message you, they will appear here.</p>
        </div>
      ) : (
        <>
          {/* Desktop Layout */}
          {!isMobileView && (
            <div className="flex h-[calc(100vh-220px)] md:h-[calc(100vh-260px)] max-h-[600px]">
              {/* Contact list - 1/3 width */}
              <div className="w-1/3 border-r overflow-y-auto">
                <ChatContactList
                  contacts={contacts}
                  selectedContactId={selectedContact?._id || null}
                  onSelectContact={handleSelectContact}
                />
              </div>

              {/* Chat area - 2/3 width */}
              <div className="w-2/3">
                {selectedContact ? (
                  <Chat
                    currentUser={currentUser}
                    otherUser={{
                      id: selectedContact._id,
                      name: selectedContact.name,
                      aiGroup: selectedContact.aiGroup
                    }}
                    onNewMessage={handleNewMessage}
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500">
                    <div className="text-center">
                      <MessageCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p>Select a client to start chatting</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile Layout */}
          {isMobileView && (
            <div className="h-[calc(100vh-280px)] relative overflow-hidden">
              {/* Mobile Contacts Overlay */}
              {isMobileContactsOpen && (
                <div className="absolute inset-0 z-20 bg-white">
                  <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                    <h3 className="font-semibold text-gray-900 flex items-center">
                      <Users className="h-5 w-5 mr-2 text-blue-600" />
                      Select Contact
                    </h3>
                    <button
                      onClick={() => setIsMobileContactsOpen(false)}
                      className="p-2 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <ArrowLeft className="h-5 w-5 text-gray-600" />
                    </button>
                  </div>
                  <div className="overflow-y-auto" style={{ height: 'calc(100vh - 320px)' }}>
                    <ChatContactList
                      contacts={contacts}
                      selectedContactId={selectedContact?._id || null}
                      onSelectContact={handleSelectContact}
                    />
                  </div>
                </div>
              )}

              {/* Mobile Chat Area */}
              {!isMobileContactsOpen && (
                <div className="h-full">
                  {selectedContact ? (
                    <Chat
                      currentUser={currentUser}
                      otherUser={{
                        id: selectedContact._id,
                        name: selectedContact.name,
                        aiGroup: selectedContact.aiGroup
                      }}
                      onNewMessage={handleNewMessage}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-500 px-4">
                      <div className="text-center max-w-sm">
                        <MessageCircle className="h-20 w-20 mx-auto mb-4 text-gray-300" />
                        <p className="font-medium mb-2 text-lg">Select a Contact</p>
                        <p className="text-sm mb-6 text-gray-400">Choose a client from your contact list to start messaging</p>
                        <button
                          onClick={() => setIsMobileContactsOpen(true)}
                          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-lg"
                        >
                          <Users className="h-5 w-5" />
                          View Contacts ({contacts.length})
                        </button>
                        {contacts.length > 0 && (
                          <p className="text-xs text-gray-400 mt-3">
                            {contacts.filter(c => c.unreadCount > 0).length} clients with unread messages
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AdminChatInterface; 