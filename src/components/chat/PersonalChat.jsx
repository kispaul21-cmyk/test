import React, { useState, useEffect, useRef } from 'react';
import { Send, Smile, Paperclip, ArrowLeft, Users } from 'lucide-react';
import { supabase } from '../../supabase';

const PersonalChat = ({ dealId, currentUserId }) => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (dealId) {
      fetchUsers();
    }
  }, [dealId]);

  useEffect(() => {
    if (selectedUser) {
      fetchMessages();
    }
  }, [selectedUser]);

  const fetchUsers = async () => {
    // Получаем всех пользователей системы для выбора
    const { data, error } = await supabase
      .from('core_users')
      .select('id, email, role_id')
      .neq('id', currentUserId) // Исключаем себя
      .order('email');

    if (!error && data) {
      setUsers(data);
    }
    setIsLoading(false);
  };

  const fetchMessages = async () => {
    if (!selectedUser) return;

    const { data, error } = await supabase
      .from('crm_messages')
      .select(`
        *,
        sender:users!sender_user_id(id, email),
        recipient:users!recipient_user_id(id, email)
      `)
      .eq('deal_id', dealId)
      .eq('chat_type', 'personal')
      .or(`and(sender_user_id.eq.${currentUserId},recipient_user_id.eq.${selectedUser.id}),and(sender_user_id.eq.${selectedUser.id},recipient_user_id.eq.${currentUserId})`)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMessages(data);
      scrollToBottom();
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    const { error } = await supabase.from('crm_messages').insert({
      deal_id: dealId,
      text: newMessage,
      chat_type: 'personal',
      sender_user_id: currentUserId,
      recipient_user_id: selectedUser.id,
      is_me: true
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

  // Если не выбран пользователь - показываем список
  if (!selectedUser) {
    return (
      <div className="flex flex-col h-full bg-gray-50">
        {/* Шапка */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            💬 Личный чат
          </h2>
          <p className="text-sm text-gray-500 mt-1">Выберите сотрудника для личного общения</p>
        </div>

        {/* Список пользователей */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-400">Загрузка...</div>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users size={48} className="text-gray-300 mb-4" />
              <div className="text-gray-400">
                <p className="text-lg mb-2">Нет доступных пользователей</p>
                <p className="text-sm">Добавьте сотрудников в систему</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-3">
              {users.map((user) => (
                <button
                  key={user.id}
                  onClick={() => setSelectedUser(user)}
                  className="flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all text-left"
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {user.email?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800 truncate">
                      {user.email}
                    </div>
                    <div className="text-sm text-gray-500">
                      Нажмите для начала общения
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Если выбран пользователь - показываем чат
  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Шапка чата */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedUser(null)}
            className="w-9 h-9 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0">
            {selectedUser.email?.[0]?.toUpperCase() || '?'}
          </div>
          
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-slate-800">
              {selectedUser.email}
            </h2>
            <p className="text-sm text-gray-500">Личная переписка</p>
          </div>
        </div>
      </div>

      {/* Сообщения */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="text-gray-400">
              <p className="text-lg mb-2">Начните диалог</p>
              <p className="text-sm">Это личная переписка с {selectedUser.email}</p>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isMyMessage = msg.sender_user_id === currentUserId;
            
            return (
              <div
                key={msg.id}
                className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[70%] flex flex-col ${isMyMessage ? 'items-end' : 'items-start'}`}>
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
                  <div className="text-xs text-gray-400 mt-1 px-1">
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

export default PersonalChat;
