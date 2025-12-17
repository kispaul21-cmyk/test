import { useState } from 'react';
import { Plus, Trash2, Users, User, Link, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import EmployeeModal from '../modals/EmployeeModal';
import InviteLinkModal from '../modals/InviteLinkModal';
import { createInvitation, resendInvitation } from '../../hooks/useInvitations';
import { CustomSelect } from '../common';

const EmployeesSettings = ({ employeesContext, currentEmployee }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);

    // Invite modal state
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [inviteData, setInviteData] = useState({ url: '', name: '', email: '' });

    if (!employeesContext) {
        return (
            <div className="space-y-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Сотрудники</h2>
                    <p className="text-sm text-gray-500">Загрузка...</p>
                </div>
            </div>
        );
    }

    const {
        employees, addEmployee, updateEmployee, deleteEmployee,
        isLoading, isSaving, ROLES, STATUSES,
        getFullName, getInitials, getEmployeePermissions
    } = employeesContext;

    const handleOpenModal = (employee = null) => {
        setEditingEmployee(employee);
        setIsModalOpen(true);
    };

    const handleSave = async (data) => {
        if (editingEmployee?.id) {
            // Редактирование существующего
            const success = await updateEmployee(editingEmployee.id, data);
            if (success) {
                setIsModalOpen(false);
                setEditingEmployee(null);
            }
        } else {
            // Создание нового сотрудника
            const result = await addEmployee({
                ...data,
                invite_status: 'pending',
                status: 'pending'
            });

            if (result && result.id) {
                setIsModalOpen(false);
                setEditingEmployee(null);

                // Создаём приглашение
                try {
                    const { inviteUrl } = await createInvitation(result.id, data.email);
                    setInviteData({
                        url: inviteUrl,
                        name: data.name || data.first_name || 'Сотрудник',
                        email: data.email
                    });
                    setIsInviteModalOpen(true);
                } catch (err) {
                    console.error('Error creating invitation:', err);
                    toast.error('Сотрудник создан, но не удалось создать приглашение');
                }
            }
        }
    };

    const handleResendInvite = async (emp, e) => {
        e.stopPropagation();

        if (!emp.email) {
            toast.error('У сотрудника не указан email');
            return;
        }

        try {
            const { inviteUrl } = await resendInvitation(emp.id, emp.email);
            setInviteData({
                url: inviteUrl,
                name: getFullName?.(emp) || emp.name || 'Сотрудник',
                email: emp.email
            });
            setIsInviteModalOpen(true);
            toast.success('Новое приглашение создано');
        } catch (err) {
            console.error('Error resending invitation:', err);
            toast.error('Не удалось создать приглашение');
        }
    };

    const getRoleColor = (role) => ROLES[role]?.color || '#6B7280';
    const getStatusColor = (status) => STATUSES?.[status]?.color || '#6B7280';

    // Компактная сводка прав
    const PermissionsSummary = ({ employee }) => {
        const perms = getEmployeePermissions?.(employee);
        if (!perms) return null;

        const menuItems = [
            { key: 'crm', label: 'CRM' },
            { key: 'tasks', label: 'Задачи' },
            { key: 'companies', label: 'Компании' },
            { key: 'analytics', label: 'Аналитика' },
            { key: 'settings', label: 'Настройки' }
        ];

        return (
            <div className="flex flex-wrap gap-1 mt-1">
                {menuItems.map(item => {
                    const hasAccess = perms?.menu?.[item.key];
                    return (
                        <span
                            key={item.key}
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                                hasAccess
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-gray-100 text-gray-400'
                            }`}
                        >
                            {hasAccess ? '✓' : '✗'}{item.label}
                        </span>
                    );
                })}
            </div>
        );
    };

    // Проверка, нужна ли кнопка "Отправить приглашение"
    const needsInvite = (emp) => {
        return !emp.user_id && (emp.invite_status === 'pending' || !emp.invite_status);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Сотрудники</h2>
                    <p className="text-sm text-gray-500">Управление командой и ролями доступа</p>
                </div>
                <button
                    onClick={() => handleOpenModal()}
                    className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition flex items-center gap-2"
                >
                    <Plus size={16} />
                    Добавить
                </button>
            </div>

            {/* Список сотрудников */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-sm font-bold text-gray-400 uppercase mb-4 flex items-center gap-2">
                    <Users size={16} />
                    Команда ({employees.length})
                </h3>

                {isLoading ? (
                    <div className="text-center py-8 text-gray-400">Загрузка...</div>
                ) : employees.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                        <User size={40} className="mx-auto mb-3 opacity-50" />
                        <p>Нет сотрудников</p>
                        <p className="text-xs mt-1">Нажмите "Добавить" чтобы создать первого сотрудника</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {employees.map(emp => {
                            const fullName = getFullName?.(emp) || emp.name || 'Без имени';
                            const initials = getInitials?.(emp) || emp.name?.[0]?.toUpperCase() || '?';
                            const status = emp.status || (emp.is_active ? 'active' : 'fired');
                            const isPending = needsInvite(emp);

                            return (
                                <div
                                    key={emp.id}
                                    className={`p-4 rounded-xl border transition cursor-pointer hover:shadow-md ${
                                        isPending
                                            ? 'bg-amber-50 border-amber-200 hover:border-amber-300'
                                            : 'bg-white border-gray-200 hover:border-blue-300'
                                    }`}
                                    onClick={() => handleOpenModal(emp)}
                                >
                                    <div className="flex items-start gap-4">
                                        {/* Аватар */}
                                        <div
                                            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                                            style={{ backgroundColor: getRoleColor(emp.role) }}
                                        >
                                            {initials}
                                        </div>

                                        {/* Основная информация */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-slate-800">{fullName}</span>
                                                {/* Метка "Это вы" для текущего пользователя */}
                                                {currentEmployee?.id === emp.id && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600 text-white">
                                                        Это вы
                                                    </span>
                                                )}
                                                {isPending ? (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500 text-white">
                                                        Ожидает приглашения
                                                    </span>
                                                ) : (
                                                    <span
                                                        className="text-[10px] px-2 py-0.5 rounded-full text-white"
                                                        style={{ backgroundColor: getStatusColor(status) }}
                                                    >
                                                        {STATUSES?.[status]?.name || status}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-sm text-gray-500 mt-0.5">
                                                {emp.position || ROLES[emp.role]?.name}
                                            </div>
                                            <div className="text-xs text-gray-400 mt-1 flex flex-wrap gap-x-3">
                                                {emp.email && <span>{emp.email}</span>}
                                                {emp.phone && <span>{emp.phone}</span>}
                                                {emp.telegram_username && <span>@{emp.telegram_username.replace('@', '')}</span>}
                                            </div>

                                            {/* Сводка прав */}
                                            <PermissionsSummary employee={emp} />
                                        </div>

                                        {/* Действия */}
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {/* Кнопка отправки приглашения */}
                                            {isPending && emp.email && (
                                                <button
                                                    onClick={(e) => handleResendInvite(emp, e)}
                                                    className="p-2 text-amber-600 hover:text-amber-700 hover:bg-amber-100 rounded-lg transition"
                                                    title="Получить ссылку-приглашение"
                                                >
                                                    <Link size={16} />
                                                </button>
                                            )}

                                            <div onClick={(e) => e.stopPropagation()} className="min-w-[100px]">
                                                <CustomSelect
                                                    value={emp.role}
                                                    onChange={(value) => updateEmployee(emp.id, { role: value })}
                                                    options={Object.entries(ROLES).map(([key, { name, color }]) => ({
                                                        value: key,
                                                        label: name,
                                                        color: color
                                                    }))}
                                                    size="sm"
                                                />
                                            </div>
                                            {/* Кнопка удаления (скрыта для текущего пользователя) */}
                                            {currentEmployee?.id !== emp.id && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteEmployee(emp.id, true, currentEmployee?.id);
                                                    }}
                                                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Описание ролей */}
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-sm font-bold text-gray-400 uppercase mb-4">Описание ролей</h3>
                <div className="grid grid-cols-2 gap-3">
                    {Object.entries(ROLES).map(([key, { name, color }]) => (
                        <div key={key} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                            <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                                style={{ backgroundColor: color }}
                            >
                                {name[0]}
                            </div>
                            <div>
                                <div className="font-medium text-slate-700 text-sm">{name}</div>
                                <div className="text-[10px] text-gray-500">
                                    {key === 'admin' && 'Полный доступ'}
                                    {key === 'head_of_sales' && 'Все сделки отдела'}
                                    {key === 'sales_manager' && 'Свои сделки'}
                                    {key === 'operations' && 'Только задачи'}
                                    {key === 'finance' && 'Финансы и документы'}
                                    {key === 'readonly' && 'Только просмотр'}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Модальное окно сотрудника */}
            <EmployeeModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingEmployee(null);
                }}
                employee={editingEmployee}
                onSave={handleSave}
                isSaving={isSaving}
            />

            {/* Модальное окно с invite-ссылкой */}
            <InviteLinkModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                inviteUrl={inviteData.url}
                employeeName={inviteData.name}
                employeeEmail={inviteData.email}
            />
        </div>
    );
};

export default EmployeesSettings;
