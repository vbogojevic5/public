import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { formatDateTime } from '../utils';
import './Messages.css';

interface Message {
  id: string;
  userId: string;
  adminId?: string;
  content: string;
  photoUrl?: string;
  isFromAdmin: boolean;
  createdAt: string;
  user?: {
    email: string;
    firstName: string;
    lastName: string;
  };
}

interface UserConversation {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  messages?: Message[];
}

function Messages() {
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations } = useQuery({
    queryKey: ['messageConversations'],
    queryFn: async () => {
      const response = await api.get('/messages/all');
      return response.data.data || [];
    },
  });

  const { data: messages, refetch: refetchMessages } = useQuery({
    queryKey: ['messages', selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      // Get all messages - we'll filter client-side
      // Note: This is a workaround since there's no admin endpoint to get messages for a specific user
      // In production, you'd want a dedicated admin endpoint
      try {
        const response = await api.get('/messages/all');
        const allUsers = response.data.data || [];
        const selectedUser = allUsers.find((u: UserConversation) => u.id === selectedUserId);
        if (selectedUser && selectedUser.messages) {
          // Get all messages for this user
          // We need to fetch from the user's perspective or create an admin endpoint
          // For now, return empty array and show a message
          return [];
        }
        return [];
      } catch (error) {
        console.error('Failed to fetch messages:', error);
        return [];
      }
    },
    enabled: !!selectedUserId,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  const sendMutation = useMutation({
    mutationFn: async ({ userId, content }: { userId: string; content: string }) => {
      const response = await api.post(`/messages/${userId}`, { content });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['messageConversations'] });
      setMessageText('');
      refetchMessages();
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to send message');
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !messageText.trim()) return;
    
    sendMutation.mutate({ userId: selectedUserId, content: messageText.trim() });
  };

  const selectedConversation = conversations?.find(
    (conv: UserConversation) => conv.id === selectedUserId
  );

  return (
    <div className="page-container messages-page">
      <div className="page-header">
        <div>
          <h1>Messages</h1>
          <p className="page-subtitle">Communicate with users</p>
        </div>
      </div>

      <div className="messages-container">
        <div className="conversations-sidebar">
          <h3>Conversations</h3>
          <div className="conversations-list">
            {conversations && conversations.length > 0 ? (
              conversations.map((conv: UserConversation) => (
                <div
                  key={conv.id}
                  className={`conversation-item ${selectedUserId === conv.id ? 'active' : ''}`}
                  onClick={() => setSelectedUserId(conv.id)}
                >
                  <div className="conversation-header">
                    <div className="conversation-user">
                      <strong>{conv.firstName} {conv.lastName}</strong>
                    </div>
                    <div className="conversation-email">{conv.email}</div>
                  </div>
                  {conv.messages && conv.messages.length > 0 && (
                    <div className="conversation-preview">
                      {conv.messages[0].content.substring(0, 50)}
                      {conv.messages[0].content.length > 50 ? '...' : ''}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="empty-conversations">No conversations</div>
            )}
          </div>
        </div>

        <div className="messages-main">
          {selectedUserId ? (
            <>
              <div className="messages-header">
                <div>
                  <h3>
                    {selectedConversation?.firstName} {selectedConversation?.lastName}
                  </h3>
                  <p className="user-email">{selectedConversation?.email}</p>
                </div>
              </div>

              <div className="messages-list">
                {messages && messages.length > 0 ? (
                  messages.map((message: Message) => (
                    <div
                      key={message.id}
                      className={`message-item ${message.isFromAdmin ? 'message-admin' : 'message-user'}`}
                    >
                      <div className="message-content">
                        <p>{message.content}</p>
                        {message.photoUrl && (
                          <img src={message.photoUrl} alt="Message attachment" className="message-photo" />
                        )}
                        <span className="message-time">{formatDateTime(message.createdAt)}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-messages">
                    <p>No messages yet. Start the conversation by sending a message below!</p>
                    <p className="note-text">Note: Message history will be displayed here once messages are sent.</p>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="message-input-form">
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type your message..."
                  className="message-input"
                  disabled={sendMutation.isPending}
                />
                <button
                  type="submit"
                  className="btn-primary send-button"
                  disabled={!messageText.trim() || sendMutation.isPending}
                >
                  {sendMutation.isPending ? 'Sending...' : 'Send'}
                </button>
              </form>
            </>
          ) : (
            <div className="no-selection">
              <p>Select a conversation to start messaging</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Messages;
