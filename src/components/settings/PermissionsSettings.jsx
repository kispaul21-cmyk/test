import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Menu, Briefcase, CheckSquare, Settings, RotateCcw, Table, List, Check, X, RefreshCw, Info } from 'lucide-react';
import { PERMISSION_GROUPS, getRolePermissions, saveRolePermissions, resetRolePermissions, DEFAULT_PERMISSIONS, loadAllPermissions } from '../../constants/permissions';
import { CustomSelect } from '../common';

const PermissionsSettings = ({ employeesContext }) => {
    const ROLES = employeesContext?.ROLES || {};
    const [viewMode, setViewMode] = useState('matrix');
    const [selectedRole, setSelectedRole] = useState('admin');
    const [permissions, setPermissions] = useState(() => getRolePermissions('admin'));
    const [allPermissions, setAllPermissions] = useState({});
    const [isSaving, setIsSaving] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [hoveredPerm, setHoveredPerm] = useState(null);

    // Короткие названия ролей для компактной таблицы
    const SHORT_ROLE_NAMES = {
        admin: 'Адм',
        head_of_sales: 'РОП',
        sales_manager: 'Мен',
        operations: 'Исп',
        finance: 'Фин',
        readonly: 'Гость'
    };

    useEffect(() => {
        const loadPermissions = async () => {
            setIsLoading(true);
            await loadAllPermissions();
            const perms = {};
            Object.keys(ROLES).forEach(role => {
                perms[role] = getRolePermissions(role);
            });
            setAllPermissions(perms);
            setPermissions(getRolePermissions(selectedRole));
            setIsLoading(false);
        };

        loadPermissions();

        const handlePermissionsChanged = () => {
            const perms = {};
            Object.keys(ROLES).forEach(role => {
                perms[role] = getRolePermissions(role);
            });
            setAllPermissions(perms);
            setPermissions(getRolePermissions(selectedRole));
        };

        window.addEventListener('permissionsChanged', handlePermissionsChanged);
        return () => window.removeEventListener('permissionsChanged', handlePermissionsChanged);
    }, [ROLES, selectedRole]);

    useEffect(() => {
        setPermissions(getRolePermissions(selectedRole));
    }, [selectedRole]);

    const handleRefresh = async () => {
        setIsLoading(true);
        await loadAllPermissions();
        const perms = {};
        Object.keys(ROLES).forEach(role => {
            perms[role] = getRolePermissions(role);
        });
        setAllPermissions(perms);
        setPermissions(getRolePermissions(selectedRole));
        setIsLoading(false);
        toast.success('Права обновлены');
    };

    const handlePermissionChange = async (role, group, permission, value) => {
        const currentPerms = getRolePermissions(role);
        const newPerms = {
            ...currentPerms,
            [group]: {
                ...currentPerms[group],
                [permission]: value
            }
        };

        if (viewMode === 'matrix') {
            setAllPermissions(prev => ({ ...prev, [role]: newPerms }));
        } else {
            setPermissions(newPerms);
        }

        setIsSaving(true);
        const success = await saveRolePermissions(role, newPerms);
        setIsSaving(false);

        if (!success) {
            if (viewMode === 'matrix') {
                setAllPermissions(prev => ({ ...prev, [role]: currentPerms }));
            } else {
                setPermissions(currentPerms);
            }
            toast.error('Ошибка сохранения');
        }
    };

    const handleReset = async (role) => {
        const roleName = ROLES[role]?.name || role;
        if (!confirm(`Сбросить права "${roleName}"?`)) return;

        const defaultPerms = DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS.readonly;

        if (viewMode === 'matrix') {
            setAllPermissions(prev => ({ ...prev, [role]: defaultPerms }));
        } else {
            setPermissions(defaultPerms);
        }

        const success = await resetRolePermissions(role);
        if (success) {
            toast.success('Сброшено');
        } else {
            await handleRefresh();
        }
    };

    const handleResetAll = async () => {
        if (!confirm('Сбросить ВСЕ права?')) return;

        const perms = {};
        Object.keys(ROLES).forEach(role => {
            perms[role] = DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS.readonly;
        });
        setAllPermissions(perms);
        setPermissions(DEFAULT_PERMISSIONS[selectedRole] || DEFAULT_PERMISSIONS.readonly);

        for (const role of Object.keys(ROLES)) {
            await resetRolePermissions(role);
        }
        toast.success('Все права сброшены');
    };

    const groupIcons = {
        menu: Menu,
        deals: Briefcase,
        tasks: CheckSquare,
        system: Settings
    };

    // Матричный режим с полными названиями
    const MatrixView = () => {
        const roleKeys = Object.keys(ROLES);

        return (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-100 border-b border-gray-200">
                                <th className="text-left px-5 py-4 text-sm font-semibold text-gray-700 sticky left-0 bg-slate-100 min-w-[250px]">
                                    Право доступа
                                </th>
                                {roleKeys.map(role => (
                                    <th key={role} className="px-3 py-4 text-center min-w-[100px]">
                                        <span className="text-sm font-semibold text-slate-700">
                                            {ROLES[role]?.name || role}
                                        </span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => (
                                <>
                                    {/* Заголовок группы */}
                                    <tr key={`group-${groupKey}`} className="bg-blue-50 border-y border-blue-100">
                                        <td colSpan={roleKeys.length + 1} className="px-5 py-3">
                                            <div className="flex items-center gap-3 text-base font-bold text-blue-700">
                                                {(() => {
                                                    const Icon = groupIcons[groupKey];
                                                    return Icon ? <Icon size={20} /> : null;
                                                })()}
                                                {group.label}
                                            </div>
                                        </td>
                                    </tr>
                                    {/* Права в группе */}
                                    {Object.entries(group.permissions).map(([permKey, perm], idx) => (
                                        <tr
                                            key={`${groupKey}-${permKey}`}
                                            className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50/50 transition-colors`}
                                        >
                                            <td className="px-5 py-3 sticky left-0 bg-inherit border-r border-gray-100">
                                                <div className="text-sm font-medium text-slate-800">{perm.label}</div>
                                                <div className="text-xs text-gray-400 mt-0.5">{perm.description}</div>
                                            </td>
                                            {roleKeys.map(role => {
                                                const isChecked = allPermissions[role]?.[groupKey]?.[permKey] ?? false;
                                                const isDisabled = role === 'admin' && groupKey === 'system' && permKey === 'manage_permissions';

                                                return (
                                                    <td key={role} className="px-3 py-3 text-center">
                                                        <button
                                                            onClick={() => !isDisabled && handlePermissionChange(role, groupKey, permKey, !isChecked)}
                                                            disabled={isDisabled || isSaving}
                                                            className={`w-10 h-10 rounded-xl flex items-center justify-center mx-auto transition-all ${
                                                                isDisabled
                                                                    ? 'bg-gray-100 cursor-not-allowed'
                                                                    : isChecked
                                                                        ? 'bg-green-500 hover:bg-green-600 text-white shadow-md'
                                                                        : 'bg-gray-200 hover:bg-gray-300 text-gray-400'
                                                            }`}
                                                        >
                                                            {isChecked ? <Check size={20} /> : <X size={20} />}
                                                        </button>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Кнопки сброса */}
                <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium text-gray-600">Сбросить к дефолтным:</span>
                    {roleKeys.map(role => (
                        <button
                            key={role}
                            onClick={() => handleReset(role)}
                            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 hover:border-red-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                        >
                            {ROLES[role]?.name || role}
                        </button>
                    ))}
                    <button
                        onClick={handleResetAll}
                        className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition flex items-center gap-2"
                    >
                        <RotateCcw size={16} />
                        Все роли
                    </button>
                </div>
            </div>
        );
    };

    // Списочный режим
    const ListView = () => (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <label className="text-sm font-semibold text-gray-700">Роль:</label>
                    <div className="min-w-[180px]">
                        <CustomSelect
                            value={selectedRole}
                            onChange={setSelectedRole}
                            options={Object.entries(ROLES).map(([key, { name, color }]) => ({
                                value: key,
                                label: name,
                                color: color
                            }))}
                        />
                    </div>
                </div>
                <button
                    onClick={() => handleReset(selectedRole)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                >
                    <RotateCcw size={16} />
                    Сбросить
                </button>
            </div>

            <div className="space-y-4">
                {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => {
                    const GroupIcon = groupIcons[groupKey] || Settings;
                    return (
                        <div key={groupKey} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 flex items-center gap-3 border-b border-gray-100 bg-gradient-to-r from-slate-50 to-white">
                                <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                                    <GroupIcon size={18} className="text-blue-600" />
                                </div>
                                <span className="font-bold text-slate-800">{group.label}</span>
                            </div>
                            <div className="p-4 space-y-2">
                                {Object.entries(group.permissions).map(([permKey, perm]) => {
                                    const isChecked = permissions?.[groupKey]?.[permKey] ?? false;
                                    const isDisabled = selectedRole === 'admin' && groupKey === 'system' && permKey === 'manage_permissions';

                                    return (
                                        <label
                                            key={permKey}
                                            className={`flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all ${
                                                isDisabled
                                                    ? 'opacity-60 cursor-not-allowed bg-gray-50'
                                                    : isChecked
                                                        ? 'bg-blue-50 hover:bg-blue-100'
                                                        : 'hover:bg-gray-50'
                                            }`}
                                        >
                                            <div className="relative flex-shrink-0">
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    disabled={isDisabled || isSaving}
                                                    onChange={(e) => handlePermissionChange(selectedRole, groupKey, permKey, e.target.checked)}
                                                    className="sr-only peer"
                                                />
                                                <div className={`w-11 h-6 rounded-full transition-all duration-200 ${
                                                    isChecked ? 'bg-blue-500' : 'bg-gray-200'
                                                }`}></div>
                                                <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-all duration-200 ${
                                                    isChecked ? 'translate-x-5' : 'translate-x-0'
                                                }`}></div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className={`text-sm font-medium ${isChecked ? 'text-blue-700' : 'text-slate-700'}`}>
                                                    {perm.label}
                                                </div>
                                                <div className="text-xs text-gray-400 mt-0.5">{perm.description}</div>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Загрузка...</div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-1">Права доступа</h2>
                    <p className="text-xs text-gray-400">Клик по ячейке переключает право</p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={handleRefresh}
                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Обновить"
                    >
                        <RefreshCw size={16} />
                    </button>

                    <div className="flex bg-gray-100 rounded-lg p-0.5">
                        <button
                            onClick={() => setViewMode('matrix')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all ${
                                viewMode === 'matrix'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <Table size={14} />
                            Таблица
                        </button>
                        <button
                            onClick={() => setViewMode('list')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all ${
                                viewMode === 'list'
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                            <List size={14} />
                            Список
                        </button>
                    </div>
                </div>
            </div>

            {viewMode === 'matrix' ? <MatrixView /> : <ListView />}
        </div>
    );
};

export default PermissionsSettings;
