import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { BACKEND_BASE_URL } from '../services/api';
import { formatDateTime } from '../utils';
import './Messages.css';

interface Message {
  id: string;
  userId: string;
  adminId?: string | null;
  messageText: string;
  photoUrl?: string | null;
  isFromAdmin: boolean;
  createdAt: string;
  user?: {
    id: string;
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
  latestMessage?: {
    messageText: string;
    createdAt: string;
    isFromAdmin: boolean;
  };
}

function Messages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const userIdFromUrl = searchParams.get('userId');
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(userIdFromUrl || null);
  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync URL param to selected conversation (e.g. from notification click)
  useEffect(() => {
    if (userIdFromUrl && userIdFromUrl !== selectedUserId) {
      setSelectedUserId(userIdFromUrl);
    }
  }, [userIdFromUrl]);

  const { data: conversations } = useQuery({
    queryKey: ['messageConversations'],
    queryFn: async () => {
      const response = await api.get('/messages/all');
      return response.data.data || [];
    },
    refetchInterval: 30000, 
    refetchIntervalInBackground: false,
  });

  const { data: messages, refetch: refetchMessages } = useQuery({
    queryKey: ['messages', selectedUserId],
    queryFn: async () => {
      if (!selectedUserId) return [];
      const response = await api.get(`/messages/user/${selectedUserId}`);
      return response.data.data || [];
    },
    enabled: !!selectedUserId,
    refetchInterval: 10000, 
    refetchIntervalInBackground: false, 
  });

  const sendMutation = useMutation({
    mutationFn: async ({ userId, messageText }: { userId: string; messageText: string }) => {
      const response = await api.post(`/messages/${userId}`, { messageText });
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
    sendMutation.mutate({ userId: selectedUserId, messageText: messageText.trim() });
  };

  const selectedConversation = conversations?.find(
    (conv: UserConversation) => conv.id === selectedUserId
  );

  return (
    <div className="page-container messages-page">
      <div className="page-header">
        <div>
          <h1>Messages</h1>
        </div>
      </div>

      <div className="messages-container">
        <div className="conversations-sidebar">
          <h3>Conversations</h3>
          <div className="conversations-list">
            {conversations && conversations.length > 0 ? (
              conversations.map((conv: UserConversation) => {
                const hasUnread = conv.latestMessage && !conv.latestMessage.isFromAdmin;
                return (
                <div
                  key={conv.id}
                  className={`conversation-item ${selectedUserId === conv.id ? 'active' : ''} ${hasUnread ? 'conversation-unread' : ''}`}
                  onClick={() => setSelectedUserId(conv.id)}
                >
                  <div className="conversation-header">
                    <div className="conversation-user">
                      <strong>{conv.firstName} {conv.lastName}</strong>
                    </div>
                    <div className="conversation-email">{conv.email}</div>
                  </div>
                  {conv.latestMessage && (
                    <div className="conversation-preview">
                      {conv.latestMessage.messageText.substring(0, 50)}
                      {conv.latestMessage.messageText.length > 50 ? '...' : ''}
                    </div>
                  )}
                </div>
              );
              })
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
                        <p>{message.messageText}</p>
                        {message.photoUrl && (
                          <img 
                            src={message.photoUrl.startsWith('http') 
                              ? message.photoUrl 
                              : `${BACKEND_BASE_URL}${message.photoUrl}`}
                            alt="Message attachment" 
                            className="message-photo"
                            onError={(e) => {
                              console.error('Failed to load image:', message.photoUrl);
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        )}
                        <span className="message-time">{formatDateTime(message.createdAt)}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-messages">
                    <p>No messages yet. User can contact support from the app; replies will appear here.</p>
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
