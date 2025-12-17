import React, { useState, useEffect, useRef } from 'react';
import { Send, Smile, Paperclip } from 'lucide-react';
import { supabase } from '../../supabase';

const GeneralChat = ({ dealId, currentUserId }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (dealId) {
      fetchMessages();
    }
  }, [dealId]);

  const fetchMessages = async () => {
    setIsLoading(true);
    
    const { data, error } = await supabase
      .from('crm_messages')
      .select(`
        *,
        sender:users!sender_user_id(id, email)
      `)
      .eq('deal_id', dealId)
      .eq('chat_type', 'general')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMessages(data);
      scrollToBottom();
    }
    
    setIsLoading(false);
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;

    const { error } = await supabase.from('crm_messages').insert({
      deal_id: dealId,
      text: newMessage,
      chat_type: 'general',
      sender_user_id: currentUserId,
      is_me: true // Для обратной совместимости
    });

    if (!error) {
      setNewMessage('');
      fetchMessages();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Сообщения */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-400">Загрузка...</div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="text-gray-400">
              <p className="text-lg mb-2">Пока нет сообщений</p>
              <p className="text-sm">Начните обсуждение по этой заявке</p>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isMyMessage = msg.is_me || msg.sender_user_id === currentUserId;
            
            return (
              <div
                key={msg.id}
                className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] ${isMyMessage ? 'items-end' : 'items-start'} flex flex-col`}>
                  {/* Автор */}
                  {!isMyMessage && (
                    <div className="text-xs font-medium text-gray-600 mb-1 px-1">
                      {msg.sender?.email || 'Неизвестный'}
                    </div>
                  )}
                  
                  {/* Пузырь сообщения */}
                  <div
                    className={`rounded-2xl px-4 py-3 shadow-sm ${
                      isMyMessage
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-slate-800 border border-gray-200'
                    }`}
                  >
                    <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.text}
                    </div>
                  </div>
                  
                  {/* Время */}
                  <div className={`text-xs text-gray-400 mt-1 px-1`}>
                    {formatTime(msg.created_at)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Поле ввода */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <div className="flex gap-3 items-end">
          <button className="flex-shrink-0 w-10 h-10 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors">
            <Paperclip size={20} />
          </button>
          
          <div className="flex-1 bg-gray-100 rounded-2xl px-4 py-2 flex items-center gap-2">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Написать сообщение..."
              className="flex-1 bg-transparent outline-none resize-none text-sm"
              rows={1}
              style={{ maxHeight: '120px' }}
            />
            <button className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors">
              <Smile size={20} />
            </button>
          </div>

          <button
            onClick={sendMessage}
            disabled={!newMessage.trim()}
            className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center text-white transition-colors shadow-sm"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default GeneralChat;
