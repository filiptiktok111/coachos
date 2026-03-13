import React from 'react';
import { ChatContact } from '../types';
import { User, MessageCircle } from 'lucide-react';

interface ChatContactListProps {
  contacts: ChatContact[];
  selectedContactId: string | null;
  onSelectContact: (contact: ChatContact) => void;
}

const ChatContactList: React.FC<ChatContactListProps> = ({ 
  contacts, 
  selectedContactId, 
  onSelectContact 
}) => {
  // Sort contacts by unread messages first, then by name
  const sortedContacts = [...contacts].sort((a, b) => {
    if (a.unreadCount !== b.unreadCount) {
      return b.unreadCount - a.unreadCount; // Unread messages first
    }
    return a.name.localeCompare(b.name); // Then alphabetically
  });
  
  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="p-3 bg-gray-50 border-b">
        <h3 className="font-medium flex items-center">
          <MessageCircle className="h-4 w-4 mr-2" />
          Chat Contacts
        </h3>
      </div>
      
      {contacts.length === 0 ? (
        <div className="p-4 text-center text-gray-500">
          No chat contacts yet
        </div>
      ) : (
        <ul className="divide-y">
          {sortedContacts.map((contact) => (
            <li 
              key={contact._id}
              onClick={() => onSelectContact(contact)}
              className={`p-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                selectedContactId === contact._id ? 'bg-blue-50' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="bg-gray-200 p-2 rounded-full flex items-center justify-center">
                    <User className="h-4 w-4 text-gray-700" />
                  </div>
                  <div className="ml-3">
                    <div className="font-medium">{contact.name}</div>
                    <div className="text-sm text-gray-500">{contact.email}</div>
                  </div>
                </div>
                
                {contact.unreadCount > 0 && (
                  <div className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {contact.unreadCount}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ChatContactList; 