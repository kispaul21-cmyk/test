import React, { useState, useEffect } from 'react';
import { MessageSquare, Users, TrendingUp, CheckSquare, FileText, Phone, Calendar } from 'lucide-react';
import { supabase } from '../../supabase';

const Timeline = ({ dealId, filter = 'all' }) => {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (dealId) {
      fetchTimeline();
    }
  }, [dealId, filter]);

  const fetchTimeline = async () => {
    setIsLoading(true);
    
    let query = supabase
      .from('crm_deal_timeline')
      .select(`
        *,
        employee:core_employees(id, first_name, last_name)
      `)
      .eq('deal_id', dealId)
      .order('created_at', { ascending: false });

    // Применяем фильтр
    if (filter !== 'all') {
      if (filter === 'chats') {
        query = query.in('event_type', ['general_chat', 'personal_chat']);
      } else if (filter === 'general') {
        query = query.eq('event_type', 'general_chat');
      } else if (filter === 'personal') {
        query = query.eq('event_type', 'personal_chat');
      } else if (filter === 'status') {
        query = query.in('event_type', ['stage_change', 'task_created', 'task_completed']);
      }
    }

    const { data, error } = await query;

    if (!error && data) {
      setEvents(data);
    }
    
    setIsLoading(false);
  };

  const getEventIcon = (eventType) => {
    const iconMap = {
      general_chat: { icon: Users, color: 'bg-blue-500' },
      personal_chat: { icon: MessageSquare, color: 'bg-purple-500' },
      stage_change: { icon: TrendingUp, color: 'bg-green-500' },
      task_created: { icon: CheckSquare, color: 'bg-orange-500' },
      task_completed: { icon: CheckSquare, color: 'bg-green-600' },
      file_uploaded: { icon: FileText, color: 'bg-indigo-500' },
      call_made: { icon: Phone, color: 'bg-pink-500' },
      meeting_scheduled: { icon: Calendar, color: 'bg-teal-500' }
    };
    
    return iconMap[eventType] || { icon: MessageSquare, color: 'bg-gray-500' };
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Только что';
    if (diffMins < 60) return `${diffMins} мин назад`;
    if (diffHours < 24) return `${diffHours} ч назад`;
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дней назад`;

    return date.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Контент */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-400">Загрузка...</div>
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="text-gray-400 text-center">
              <p className="text-lg mb-2">Пока нет событий</p>
              <p className="text-sm">История появится когда начнется работа по заявке</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {events.map((event, index) => {
              const { icon: Icon, color } = getEventIcon(event.event_type);
              
              return (
                <div key={event.id} className="relative">
                  {/* Вертикальная линия */}
                  {index < events.length - 1 && (
                    <div className="absolute left-4 top-10 bottom-0 w-0.5 bg-gray-200"></div>
                  )}
                  
                  <div className="flex gap-4">
                    {/* Иконка */}
                    <div className={`flex-shrink-0 w-8 h-8 rounded-lg ${color} flex items-center justify-center shadow-sm`}>
                      <Icon size={16} className="text-white" />
                    </div>

                    {/* Карточка события */}
                    <div className="flex-1 bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="text-sm font-semibold text-slate-800">
                            {event.employee
                              ? `${event.employee.first_name} ${event.employee.last_name || ''}`.trim()
                              : 'Система'}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            {formatDate(event.created_at)}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-sm text-gray-700 leading-relaxed">
                        {event.message}
                      </div>

                      {/* Метаданные */}
                      {event.metadata?.recipient_employee_id && (
                        <div className="mt-2 text-xs text-gray-500">
                          💬 Личное сообщение
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Timeline;
