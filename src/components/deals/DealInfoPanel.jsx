import React, { useState } from 'react';
import { X, Phone, Mail, FileText, CheckSquare, Building2, Users, TrendingUp, Calendar, Download, Eye } from 'lucide-react';
import { motion } from 'framer-motion';

const DealInfoPanel = ({ deal, onClose }) => {
    const [activeTab, setActiveTab] = useState('contacts');

    const tabs = [
        { id: 'contacts', label: 'Контакты', icon: <Users size={16} /> },
        { id: 'history', label: 'История', icon: <Phone size={16} /> },
        { id: 'files', label: 'Файлы', icon: <FileText size={16} /> },
        { id: 'tasks', label: 'Задачи', icon: <CheckSquare size={16} /> },
        { id: 'analytics', label: 'Аналитика', icon: <TrendingUp size={16} /> }
    ];

    // Mock данные
    const mockContacts = [
        { id: 1, name: 'Иван Петров', position: 'Директор', phone: '+7 (921) 897-25-80', email: 'ivanov@mail.ru', telegram: '@ivanov_tg', isPrimary: true },
        { id: 2, name: 'Мария Сидорова', position: 'Бухгалтер', phone: '+7 (921) 123-45-67', email: 'maria@mail.ru', isPrimary: false }
    ];

    const mockCalls = [
        { id: 1, direction: 'outgoing', contactName: 'Иван Петров', duration: 332, date: '2024-11-25T14:30:00', status: 'completed', notes: 'Обсудили цены на серверы' },
        { id: 2, direction: 'incoming', contactName: 'Мария Сидорова', duration: 0, date: '2024-11-24T10:15:00', status: 'missed' }
    ];

    const mockMeetings = [
        { id: 1, title: 'Демонстрация', location: 'Офис клиента', date: '2024-11-20T15:00:00', status: 'completed', outcome: 'Запросили КП' },
        { id: 2, title: 'Подписание договора', location: 'Наш офис', date: '2024-11-30T11:00:00', status: 'scheduled' }
    ];

    const mockFiles = [
        { id: 1, name: 'Договор_№1234.pdf', size: 251658, date: '2024-11-25' },
        { id: 2, name: 'КП.docx', size: 1258291, date: '2024-11-20' },
        { id: 3, name: 'Счет.pdf', size: 184320, date: '2024-11-18' }
    ];

    const mockTasks = [
        { id: 1, text: 'Отправить договор', dueDate: '2024-11-29', assignee: 'Ты', isDone: false },
        { id: 2, text: 'Получить подпись', dueDate: '2024-12-02', assignee: 'Иван', isDone: false },
        { id: 3, text: 'Отправить КП', dueDate: '2024-11-26', assignee: 'Ты', isDone: true }
    ];

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    };

    const formatDuration = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m} мин ${s} сек`;
    };

    const formatDate = (d) => new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const formatDateTime = (d) => new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    return (
        <motion.div
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute top-0 left-0 right-0 bg-white rounded-b-2xl shadow-2xl z-50 flex flex-col"
            style={{ maxHeight: '85vh' }}
        >
            {/* ПОЛОСКА-ИНДИКАТОР - ЗОНА ЗАКРЫТИЯ */}
            <div
                className="flex-shrink-0 flex items-center justify-center py-3 cursor-pointer hover:bg-blue-50 transition-colors duration-200"
                onClick={onClose}
            >
                <div className="w-12 h-1 bg-gray-300 rounded-full"></div>
            </div>

            {/* Шапка */}
            <div className="flex-shrink-0 bg-white border-b border-gray-200">
                <div className="p-6 pb-4">
                    <div className="flex items-start justify-between mb-4">
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <X size={24} />
                        </button>
                    </div>
                    <div className="flex flex-col items-center">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold mb-3">
                            {deal.company_name ? deal.company_name[0].toUpperCase() : deal.title[0].toUpperCase()}
                        </div>
                        <h2 className="text-xl font-bold text-slate-800 text-center mb-1">
                            {deal.company_name || deal.title}
                        </h2>
                        {deal.inn && <p className="text-sm text-gray-500 mb-2">ИНН: {deal.inn}</p>}
                        <span className="px-3 py-1 bg-green-50 text-green-700 text-sm font-medium rounded-full">
                            🟢 Сделка активна
                        </span>
                    </div>
                </div>

                {/* Быстрые действия */}
                <div className="grid grid-cols-4 gap-2 px-6 pb-4">
                    <button className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-blue-50">
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                            <Phone size={20} className="text-blue-600" />
                        </div>
                        <span className="text-xs font-medium text-slate-700">Звонок</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-blue-50">
                        <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                            <Mail size={20} className="text-purple-600" />
                        </div>
                        <span className="text-xs font-medium text-slate-700">Письмо</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-blue-50">
                        <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                            <FileText size={20} className="text-green-600" />
                        </div>
                        <span className="text-xs font-medium text-slate-700">Договор</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-blue-50">
                        <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                            <CheckSquare size={20} className="text-orange-600" />
                        </div>
                        <span className="text-xs font-medium text-slate-700">Задача</span>
                    </button>
                </div>
            </div>

            {/* Табы */}
            <div className="flex-shrink-0 border-b border-gray-200 bg-white">
                <div className="flex overflow-x-auto">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-6 py-3 font-medium text-sm whitespace-nowrap border-b-2 ${activeTab === tab.id
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Контент */}
            <div className="flex-1 overflow-y-auto p-6">
                {activeTab === 'contacts' && (
                    <div className="space-y-3">
                        {mockContacts.map(c => (
                            <div key={c.id} className="p-4 bg-gray-50 rounded-xl">
                                <div className="flex items-start justify-between mb-3">
                                    <div>
                                        <div className="font-medium text-slate-800 flex items-center gap-2">
                                            {c.name}
                                            {c.isPrimary && <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">Основной</span>}
                                        </div>
                                        {c.position && <div className="text-sm text-gray-500">{c.position}</div>}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-sm text-blue-600"><Phone size={14} />{c.phone}</a>}
                                    {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-sm text-blue-600"><Mail size={14} />{c.email}</a>}
                                    {c.telegram && <a href={`https://t.me/${c.telegram.replace('@', '')}`} className="flex items-center gap-2 text-sm text-blue-600">💬 {c.telegram}</a>}
                                </div>
                            </div>
                        ))}
                        <button className="w-full py-3 text-sm text-blue-600 font-medium border-2 border-dashed border-gray-300 rounded-xl hover:border-blue-300">
                            + Добавить контакт
                        </button>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="space-y-6">
                        <div>
                            <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><Phone size={16} />Звонки</h4>
                            <div className="space-y-2">
                                {mockCalls.map(call => (
                                    <div key={call.id} className="p-4 bg-gray-50 rounded-xl">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{call.direction === 'outgoing' ? '↗️' : '↙️'}</span>
                                                <span className="text-sm font-medium">{call.direction === 'outgoing' ? 'Исходящий' : 'Входящий'}</span>
                                            </div>
                                            <span className="text-xs text-gray-500">{formatDateTime(call.date)}</span>
                                        </div>
                                        <div className="text-sm text-gray-700 ml-7 font-medium">{call.contactName}</div>
                                        <div className="text-sm text-gray-500 ml-7">
                                            {call.status === 'completed' && call.duration > 0 && <span>{formatDuration(call.duration)}</span>}
                                            {call.status === 'missed' && <span className="text-red-500">Пропущен ❌</span>}
                                        </div>
                                        {call.notes && <div className="text-sm text-gray-600 ml-7 mt-2 italic bg-white p-2 rounded">"{call.notes}"</div>}
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2"><Calendar size={16} />Встречи</h4>
                            <div className="space-y-2">
                                {mockMeetings.map(m => (
                                    <div key={m.id} className="p-4 bg-gray-50 rounded-xl">
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{m.status === 'completed' ? '✅' : '🗓️'}</span>
                                                <span className="text-sm font-medium">{m.title}</span>
                                            </div>
                                        </div>
                                        <div className="text-sm text-gray-600 ml-7">📍 {m.location}</div>
                                        <div className="text-sm text-gray-500 ml-7">{formatDateTime(m.date)}</div>
                                        {m.outcome && <div className="text-sm text-gray-700 ml-7 mt-2 bg-white p-2 rounded"><span className="font-medium">Итог:</span> {m.outcome}</div>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'files' && (
                    <div className="space-y-2">
                        {mockFiles.map(f => (
                            <div key={f.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                                        <FileText size={20} className="text-blue-600" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-medium text-slate-800 truncate">{f.name}</div>
                                        <div className="text-xs text-gray-500">{formatDate(f.date)} • {formatFileSize(f.size)}</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="p-2 hover:bg-gray-200 rounded-lg"><Eye size={18} className="text-gray-600" /></button>
                                    <button className="p-2 hover:bg-gray-200 rounded-lg"><Download size={18} className="text-gray-600" /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'tasks' && (
                    <div className="space-y-6">
                        <div>
                            <h4 className="text-sm font-semibold text-slate-700 mb-3">⚡ Активные ({mockTasks.filter(t => !t.isDone).length})</h4>
                            <div className="space-y-2">
                                {mockTasks.filter(t => !t.isDone).map(task => (
                                    <div key={task.id} className="p-4 bg-gray-50 rounded-xl">
                                        <div className="flex items-start gap-3">
                                            <div className="w-5 h-5 mt-0.5 rounded border-2 border-gray-300 flex-shrink-0"></div>
                                            <div className="flex-1">
                                                <div className="text-sm font-medium text-slate-800">{task.text}</div>
                                                <div className="text-xs text-gray-500 mt-1">До: {formatDate(task.dueDate)} • {task.assignee}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-slate-700 mb-3">✅ Выполнено ({mockTasks.filter(t => t.isDone).length})</h4>
                            <div className="space-y-2">
                                {mockTasks.filter(t => t.isDone).map(task => (
                                    <div key={task.id} className="p-4 bg-gray-50 rounded-xl opacity-60">
                                        <div className="flex items-start gap-3">
                                            <div className="w-5 h-5 mt-0.5 rounded bg-blue-600 flex items-center justify-center flex-shrink-0">
                                                <CheckSquare size={12} className="text-white" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-sm font-medium text-slate-800 line-through">{task.text}</div>
                                                <div className="text-xs text-gray-500 mt-1">Выполнено: {formatDate(task.dueDate)}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'analytics' && (
                    <div className="space-y-4">
                        <div className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl">
                            <div className="text-sm font-semibold text-slate-700 mb-3">📊 Прогресс</div>
                            <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                                <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full" style={{ width: '60%' }}></div>
                            </div>
                            <div className="text-sm text-gray-600">60% пройдено</div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-4 bg-gray-50 rounded-xl">
                                <div className="text-xs text-gray-500 mb-1">⏱️ Время</div>
                                <div className="text-2xl font-bold text-slate-800">13 дней</div>
                                <div className="text-xs text-gray-500 mt-1">Средний: 21</div>
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 rounded-xl">
                            <div className="text-sm font-semibold text-slate-700 mb-3">📈 Активность</div>
                            <div className="grid grid-cols-4 gap-3 text-center">
                                <div className="p-3 bg-white rounded-lg">
                                    <div className="text-2xl font-bold">47</div>
                                    <div className="text-xs text-gray-500 mt-1">Сообщений</div>
                                </div>
                                <div className="p-3 bg-white rounded-lg">
                                    <div className="text-2xl font-bold">5</div>
                                    <div className="text-xs text-gray-500 mt-1">Звонков</div>
                                </div>
                                <div className="p-3 bg-white rounded-lg">
                                    <div className="text-2xl font-bold">1</div>
                                    <div className="text-xs text-gray-500 mt-1">Встреч</div>
                                </div>
                                <div className="p-3 bg-white rounded-lg">
                                    <div className="text-2xl font-bold">12</div>
                                    <div className="text-xs text-gray-500 mt-1">Файлов</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default DealInfoPanel;