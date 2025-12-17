import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { X, Phone, Mail, User, Building2, Briefcase, IdCard, CheckSquare, Loader, Sparkles, Plus, Minus, MapPin } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { fetchCompanyByINN, getDaDataApiKey } from '../../services/DaDataService';
import { supabase } from '../../supabase';
import { ADDITIONAL_FIELDS } from '../../constants/companyFields';
import { CustomSelect } from '../common';
import { getProductTypes } from '../../constants/productTypes';
import { CLIENT_SOURCES, CLIENT_STAGES, TAX_TYPES, getStageInfo } from '../../constants/companies';

// --- МОДАЛКА СОЗДАНИЯ СДЕЛКИ (ШИРОКАЯ С ДВУМЯ КОЛОНКАМИ) ---
export const DealModal = ({ isOpen, onClose, data, onChange, onSave, stages, companies = [], isSaving = false }) => {
    const [showCompanySuggestions, setShowCompanySuggestions] = useState(false);
    const [filteredCompanies, setFilteredCompanies] = useState([]);
    const [innValue, setInnValue] = useState('');
    const [noInn, setNoInn] = useState(false);
    const [isFetchingInn, setIsFetchingInn] = useState(false);
    const [innError, setInnError] = useState(null);
    const [foundCompany, setFoundCompany] = useState(null);
    const [dealType, setDealType] = useState('server');
    const [productTypes, setProductTypes] = useState(() => getProductTypes());

    // Слушаем изменения типов товаров
    useEffect(() => {
        const handleChange = () => setProductTypes(getProductTypes());
        window.addEventListener('productTypesChanged', handleChange);
        return () => window.removeEventListener('productTypesChanged', handleChange);
    }, []);

    // Получить иконку по имени
    const getIconComponent = (iconName) => {
        return LucideIcons[iconName] || LucideIcons.Package;
    };

    useEffect(() => {
        if (isOpen) {
            if (data.selectedCompanyId) {
                const company = companies.find(c => c.id === data.selectedCompanyId);
                if (company) {
                    setInnValue(company.inn || '');
                    setFoundCompany(company);
                }
            } else {
                setInnValue('');
                setFoundCompany(null);
            }
            // Загружаем deal_type при редактировании или устанавливаем первый доступный тип как дефолт
            const defaultType = productTypes[0]?.id || 'server';
            setDealType(data.deal_type || defaultType);
            setNoInn(false);
            setInnError(null);
        }
    }, [isOpen, data.selectedCompanyId, data.deal_type, companies, productTypes]);

    if (!isOpen) return null;

    const handleCompanyInput = (value) => {
        onChange({ ...data, company: value });
        
        if (value.trim().length >= 2) {
            const filtered = companies.filter(c => 
                c.name.toLowerCase().includes(value.toLowerCase())
            ).slice(0, 5);
            
            setFilteredCompanies(filtered);
            setShowCompanySuggestions(filtered.length > 0);
        } else {
            setShowCompanySuggestions(false);
        }
    };

    const selectCompany = (company) => {
        onChange({ ...data, company: company.name, selectedCompanyId: company.id });
        setInnValue(company.inn || '');
        setShowCompanySuggestions(false);
        setFoundCompany(company);
    };

    const handleInnChange = async (value) => {
        setInnValue(value);
        setInnError(null);
        setFoundCompany(null);

        if (value.trim().length < 10) return;

        const existing = companies.find(c => c.inn === value.trim());
        if (existing) {
            onChange({ ...data, company: existing.name, selectedCompanyId: existing.id });
            setFoundCompany(existing);
            return;
        }

        if (value.trim().length >= 10) {
            setIsFetchingInn(true);
            try {
                const apiKey = await getDaDataApiKey(supabase);
                
                if (!apiKey) {
                    setInnError('DaData не настроена');
                    setIsFetchingInn(false);
                    return;
                }

                const companyData = await fetchCompanyByINN(value.trim(), apiKey);
                
                if (companyData) {
                    onChange({ 
                        ...data, 
                        company: companyData.name,
                        dadataCompany: companyData
                    });
                    setFoundCompany({ name: companyData.name, isNew: true });
                } else {
                    setInnError('ИНН не найден в базе ФНС');
                }
            } catch (err) {
                setInnError('Ошибка при запросе DaData');
            } finally {
                setIsFetchingInn(false);
            }
        }
    };

    const handleSave = () => {
        if (!data.title?.trim()) {
            toast.error('Введите название сделки');
            return;
        }

        if (!noInn && innValue.trim().length > 0 && innValue.trim().length < 10) {
            toast.error('ИНН должен содержать 10 или 12 цифр');
            return;
        }

        if (!noInn && !innValue.trim() && !data.company?.trim()) {
            toast.error('Введите название компании или ИНН');
            return;
        }

        // Всегда устанавливаем deal_type из локального state перед сохранением
        const finalDealType = dealType || productTypes[0]?.id || 'server';
        onChange({ ...data, deal_type: finalDealType });

        // Даём React время обновить state
        setTimeout(() => {
            onSave();
        }, 10);
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-opacity">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
                <div className="px-8 py-5 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 flex justify-between items-center flex-shrink-0">
                    <h2 className="text-xl font-bold text-slate-800">
                        {data.dealId ? 'Редактирование сделки' : 'Новая сделка'}
                    </h2>
                    <button onClick={onClose} className="p-2 hover:bg-white hover:shadow-sm rounded-full text-gray-400 hover:text-gray-600 transition">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-8 overflow-y-auto flex-1">
                    <div className="grid grid-cols-[1fr_1px_1fr] gap-8">
                        <div className="space-y-6">
                            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Данные сделки</div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Что продаем? *</label>
                                <div className="relative">
                                    <Briefcase className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input type="text" value={data.title} onChange={e => onChange({ ...data, title: e.target.value })} placeholder="Поставка оборудования" className="w-full pl-11 pr-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm font-medium text-slate-800"/>
                                </div>
                                <div className="flex items-center justify-between mt-3">
                                    <div className="flex gap-2 flex-wrap">
                                        {productTypes.map(pt => {
                                            const Icon = getIconComponent(pt.icon);
                                            const isSelected = dealType === pt.id;
                                            return (
                                                <label key={pt.id} className="cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="dealType"
                                                        checked={isSelected}
                                                        onChange={() => { setDealType(pt.id); onChange({ ...data, deal_type: pt.id }); }}
                                                        className="hidden"
                                                    />
                                                    <div
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase flex items-center gap-2 transition ${
                                                            isSelected
                                                                ? 'border'
                                                                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                                        }`}
                                                        style={isSelected ? {
                                                            backgroundColor: `${pt.color}20`,
                                                            color: pt.color,
                                                            borderColor: pt.color
                                                        } : {}}
                                                    >
                                                        <Icon size={12}/>
                                                        {pt.title}
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    {data.dealId && <div className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">ID: {data.dealId}</div>}
                                </div>
                            </div>
                            <div className="relative">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Клиент (Компания) *</label>
                                <div className="relative">
                                    <Building2 className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input type="text" value={data.company} onChange={e => handleCompanyInput(e.target.value)} onFocus={() => {if (filteredCompanies.length > 0) setShowCompanySuggestions(true);}} placeholder="ООО Вектор" className="w-full pl-11 pr-10 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm font-medium text-slate-800"/>
                                    {foundCompany && <div className="absolute right-3 top-3"><CheckSquare size={18} className="text-green-600"/></div>}
                                </div>
                                {showCompanySuggestions && <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-10 max-h-60 overflow-y-auto">{filteredCompanies.map(company => <button key={company.id} onClick={() => selectCompany(company)} className="w-full text-left px-4 py-3 hover:bg-blue-50 transition border-b border-gray-100 last:border-0"><div className="font-semibold text-slate-800">{company.name}</div>{company.inn && <div className="text-xs text-gray-500 mt-1">ИНН: {company.inn}</div>}</button>)}</div>}
                                {foundCompany && foundCompany.isNew && <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700">✓ Новая компания будет создана из DaData</div>}
                            </div>
                            <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">ИНН</label>
                                    <div className="relative">
                                        <input type="text" value={innValue} onChange={e => handleInnChange(e.target.value)} placeholder="0000000000" disabled={noInn} className={`w-full pl-4 pr-10 py-3 border rounded-xl outline-none focus:border-blue-500 transition font-mono text-sm text-slate-700 ${noInn ? 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200' : 'bg-blue-50 border-blue-100 focus:bg-white focus:ring-2 focus:ring-blue-500/20'}`}/>
                                        {isFetchingInn && <div className="absolute right-3 top-3"><Loader size={18} className="animate-spin text-blue-600"/></div>}
                                    </div>
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer mb-3 whitespace-nowrap"><input type="checkbox" checked={noInn} onChange={e => {setNoInn(e.target.checked);if (e.target.checked) {setInnValue('');setInnError(null);setFoundCompany(null);}}} className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"/><span className="text-sm text-gray-700 font-semibold">Нет ИНН</span></label>
                            </div>
                            {innError && !noInn && <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">⚠️ {innError}</div>}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Этап</label>
                                <CustomSelect
                                    value={data.stage}
                                    onChange={(value) => onChange({ ...data, stage: value })}
                                    options={stages.map(s => ({ value: s.id, label: s.name, color: s.color }))}
                                    placeholder="Выберите этап"
                                    className="w-full"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Сумма</label>
                                    <div className="relative">
                                        <input type="number" value={data.value || ''} onChange={e => onChange({ ...data, value: e.target.value })} placeholder="0" className="w-full pl-4 pr-8 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm font-medium text-slate-800"/>
                                        <span className="absolute right-3 top-3 text-gray-500 text-sm font-medium">₽</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Оплачено</label>
                                    <div className="relative">
                                        <input type="number" value={data.paid_amount || ''} onChange={e => onChange({ ...data, paid_amount: e.target.value })} placeholder="0" className="w-full pl-4 pr-8 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm font-medium text-slate-800"/>
                                        <span className="absolute right-3 top-3 text-gray-500 text-sm font-medium">₽</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-200 w-px"></div>
                        <div className="space-y-6 flex flex-col">
                            <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Контактное лицо</div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Имя Фамилия</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input type="text" value={data.contact_name || ''} onChange={e => onChange({ ...data, contact_name: e.target.value })} placeholder="Иван Иванов" className="w-full pl-11 pr-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-800"/>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Должность</label>
                                <div className="relative">
                                    <IdCard className="absolute left-3 top-3 text-gray-400" size={18} />
                                    <input type="text" value={data.contact_position || ''} onChange={e => onChange({ ...data, contact_position: e.target.value })} placeholder="Генеральный директор" className="w-full pl-11 pr-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-800"/>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Телефон</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input type="tel" value={data.contact_phone || ''} onChange={e => onChange({ ...data, contact_phone: e.target.value })} placeholder="+7..." className="w-full pl-11 pr-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-800"/>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
                                        <input type="email" value={data.contact_email || ''} onChange={e => onChange({ ...data, contact_email: e.target.value })} placeholder="mail@..." className="w-full pl-11 pr-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-800"/>
                                    </div>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">Комментарий</label>
                                <textarea value={data.comment || ''} onChange={e => onChange({ ...data, comment: e.target.value })} placeholder="Дополнительная информация..." className="w-full flex-1 px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition text-sm text-slate-800 resize-none"/>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="px-8 py-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-t border-gray-200 flex justify-end flex-shrink-0">
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="px-10 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transform active:scale-[0.98] transition-all duration-200 flex items-center gap-2"
                    >
                        {isSaving && <Loader size={18} className="animate-spin" />}
                        {isSaving ? 'Сохранение...' : (data.dealId ? 'Сохранить изменения' : 'Создать сделку')}
                    </button>
                </div>
            </div>
        </div>
    );
};
export const CompanyModal = ({ isOpen, onClose, company, onChange, onSave, isSaving = false }) => {
    const [isFetching, setIsFetching] = useState(false);
    const [fetchError, setFetchError] = useState(null);
    const [fetchSuccess, setFetchSuccess] = useState(false);
    const [showFieldSelector, setShowFieldSelector] = useState(false);
    const [visibleFields, setVisibleFields] = useState([]);
    const [companyDeals, setCompanyDeals] = useState([]);
    const [loadingDeals, setLoadingDeals] = useState(false);

    // Загружаем видимые поля при открытии (useEffect должен быть ДО return null!)
    useEffect(() => {
        if (isOpen && company && company.visible_fields && Array.isArray(company.visible_fields)) {
            setVisibleFields(company.visible_fields);
        } else if (isOpen && company) {
            setVisibleFields([]);
        }
    }, [company?.id, isOpen]);

    // Загрузка сделок компании
    useEffect(() => {
        const fetchCompanyDeals = async () => {
            if (isOpen && company && company.id) {
                setLoadingDeals(true);
                try {
                    const { data: dealsData, error: dealsError } = await supabase
                        .from('crm_deals')
                        .select('*')
                        .eq('company_id', company.id)
                        .order('created_at', { ascending: false });

                    if (dealsError) {
                        console.error('Ошибка загрузки сделок:', dealsError);
                        setCompanyDeals([]);
                        setLoadingDeals(false);
                        return;
                    }

                    const { data: stagesData, error: stagesError } = await supabase
                        .from('crm_stages')
                        .select('*');

                    if (stagesError) {
                        console.error('Ошибка загрузки этапов:', stagesError);
                    }

                    const dealsWithStages = (dealsData || []).map(deal => ({
                        ...deal,
                        stage_info: stagesData?.find(s => s.id === deal.stage) || null
                    }));

                    setCompanyDeals(dealsWithStages);
                } catch (err) {
                    console.error('Ошибка загрузки сделок:', err);
                    setCompanyDeals([]);
                } finally {
                    setLoadingDeals(false);
                }
            }
        };

        fetchCompanyDeals();
    }, [isOpen, company?.id]);

    if (!isOpen || !company) return null;

    // Функция автозаполнения по ИНН
    const handleFetchByINN = async () => {
        if (!company.inn || company.inn.trim().length < 10) {
            setFetchError('Введите корректный ИНН (10 или 12 цифр)');
            return;
        }

        setIsFetching(true);
        setFetchError(null);
        setFetchSuccess(false);

        try {
            const apiKey = await getDaDataApiKey(supabase);

            if (!apiKey) {
                setFetchError('Интеграция DaData не настроена. Перейдите в Настройки → Интеграции');
                setIsFetching(false);
                return;
            }

            const companyData = await fetchCompanyByINN(company.inn, apiKey);

            if (!companyData) {
                setFetchError('Компания с таким ИНН не найдена');
                setIsFetching(false);
                return;
            }

            // Обновляем все поля компании
            onChange({
                ...company,
                name: companyData.name || company.name,
                inn: companyData.inn || company.inn,
                kpp: companyData.kpp || company.kpp,
                ogrn: companyData.ogrn || company.ogrn,
                legal_address: companyData.legal_address || company.legal_address,
                director: companyData.director || company.director,
                bank_bik: companyData.bank_bik || company.bank_bik,
                bank_name: companyData.bank_name || company.bank_name,
                // Дополнительные поля
                okpo: companyData.okpo || company.okpo,
                okved: companyData.okved || company.okved,
                director_post: companyData.director_post || company.director_post,
                phone: companyData.phone || company.phone,
                email: companyData.email || company.email,
                website: companyData.website || company.website,
                status: companyData.status || company.status,
                registration_date: companyData.registration_date || company.registration_date,
                capital: companyData.capital || company.capital,
                employee_count: companyData.employee_count || company.employee_count,
                full_name: companyData.full_name || company.full_name,
                short_name: companyData.short_name || company.short_name,
                opf: companyData.opf || company.opf,
                postal_code: companyData.postal_code || company.postal_code,
            });

            setFetchSuccess(true);
            
            setTimeout(() => {
                setFetchSuccess(false);
            }, 3000);

        } catch (error) {
            setFetchError(error.message || 'Ошибка при получении данных. Попробуйте позже.');
        } finally {
            setIsFetching(false);
        }
    };

    // Добавить дополнительное поле
    const addField = (fieldKey) => {
        if (!visibleFields.includes(fieldKey)) {
            const newVisibleFields = [...visibleFields, fieldKey];
            setVisibleFields(newVisibleFields);
            onChange({ ...company, visible_fields: newVisibleFields });
        }
        setShowFieldSelector(false);
    };

    // Удалить дополнительное поле
    const removeField = (fieldKey) => {
        const newVisibleFields = visibleFields.filter(f => f !== fieldKey);
        setVisibleFields(newVisibleFields);
        onChange({ ...company, visible_fields: newVisibleFields });
    };

    // Доступные для добавления поля
    const availableFields = ADDITIONAL_FIELDS.filter(field => !visibleFields.includes(field.key));

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8 overflow-hidden transform transition-all">

                {/* Хедер */}
                <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50/80">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">
                            {company.id ? 'Редактирование компании' : 'Новая компания'}
                        </h2>
                        <p className="text-xs text-gray-500 mt-1">Заполните реквизиты и контакты</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-white hover:shadow-md rounded-full text-gray-400 hover:text-red-500 transition"><X size={24} /></button>
                </div>

                {/* Тело */}
                <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                    
                    {/* СТАНДАРТНЫЕ ПОЛЯ */}
                    
                    {/* Название компании */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Название компании *</label>
                        <input
                            type="text"
                            value={company.name || ''}
                            onChange={e => onChange({ ...company, name: e.target.value })}
                            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:bg-white transition font-bold text-xl text-slate-800 placeholder-gray-300"
                        />
                    </div>

                    {/* Тип компании: Клиент / Поставщик */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Тип компании</label>
                        <div className="flex gap-6">
                            <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={company.is_customer ?? true}
                                    onChange={e => onChange({ ...company, is_customer: e.target.checked })}
                                    className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                />
                                <span className={`text-sm font-semibold transition ${company.is_customer !== false ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'}`}>
                                    Клиент
                                </span>
                            </label>
                            <label className="flex items-center gap-3 cursor-pointer group">
                                <input
                                    type="checkbox"
                                    checked={company.is_supplier ?? false}
                                    onChange={e => onChange({ ...company, is_supplier: e.target.checked })}
                                    className="w-5 h-5 rounded border-gray-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                                />
                                <span className={`text-sm font-semibold transition ${company.is_supplier ? 'text-orange-600' : 'text-gray-500 group-hover:text-gray-700'}`}>
                                    Поставщик
                                </span>
                            </label>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">Компания может быть одновременно и клиентом, и поставщиком</p>
                    </div>

                    {/* Источник и Стадия клиента (только для клиентов) */}
                    {company.is_customer !== false && (
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Источник</label>
                                <select
                                    value={company.source || ''}
                                    onChange={e => onChange({ ...company, source: e.target.value })}
                                    className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-slate-700"
                                >
                                    <option value="">Не указан</option>
                                    {CLIENT_SOURCES.map(s => (
                                        <option key={s.id} value={s.id}>{s.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Стадия клиента</label>
                                <select
                                    value={company.client_stage || 'potential'}
                                    onChange={e => onChange({ ...company, client_stage: e.target.value })}
                                    className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-slate-700"
                                >
                                    {CLIENT_STAGES.map(s => (
                                        <option key={s.id} value={s.id}>{s.label}</option>
                                    ))}
                                </select>
                                {company.client_stage && (
                                    <div className="mt-2">
                                        {(() => {
                                            const stage = getStageInfo(company.client_stage);
                                            return (
                                                <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${stage.bgClass} ${stage.textClass}`}>
                                                    {stage.label}
                                                </span>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Тип налогообложения */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Налогообложение</label>
                        <div className="flex flex-wrap gap-2">
                            {TAX_TYPES.map(tax => (
                                <label key={tax.id} className="cursor-pointer">
                                    <input
                                        type="radio"
                                        name="taxType"
                                        checked={(company.tax_type || 'vat_22') === tax.id}
                                        onChange={() => onChange({ ...company, tax_type: tax.id })}
                                        className="hidden"
                                    />
                                    <div className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition ${
                                        (company.tax_type || 'vat_22') === tax.id
                                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                                    }`}>
                                        {tax.label}
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* География */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                            <MapPin size={12} className="inline mr-1" />
                            География
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                            <input
                                type="text"
                                value={company.city || ''}
                                onChange={e => onChange({ ...company, city: e.target.value })}
                                placeholder="Город"
                                className="p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-slate-700"
                            />
                            <input
                                type="text"
                                value={company.region || ''}
                                onChange={e => onChange({ ...company, region: e.target.value })}
                                placeholder="Регион"
                                className="p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-slate-700"
                            />
                            <input
                                type="text"
                                value={company.country || 'Россия'}
                                onChange={e => onChange({ ...company, country: e.target.value })}
                                placeholder="Страна"
                                className="p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-slate-700"
                            />
                        </div>
                    </div>

                    {/* ИНН с кнопкой автозаполнения */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">ИНН *</label>
                        <div className="flex gap-3">
                            <input 
                                type="text" 
                                value={company.inn || ''} 
                                onChange={e => {
                                    onChange({ ...company, inn: e.target.value });
                                    setFetchError(null);
                                    setFetchSuccess(false);
                                }}
                                placeholder="0000000000" 
                                className="flex-1 p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition font-mono text-slate-700" 
                            />
                            <button
                                onClick={handleFetchByINN}
                                disabled={isFetching || !company.inn || company.inn.trim().length < 10}
                                className={`px-6 py-3 rounded-xl font-bold text-sm transition-all duration-200 flex items-center gap-2 ${
                                    isFetching 
                                        ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                                        : fetchSuccess
                                        ? 'bg-green-600 text-white'
                                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl active:scale-95'
                                }`}
                                title="Заполнить данные компании автоматически по ИНН"
                            >
                                {isFetching ? (
                                    <>
                                        <Loader size={18} className="animate-spin" />
                                        Загрузка...
                                    </>
                                ) : fetchSuccess ? (
                                    <>
                                        <Sparkles size={18} />
                                        Заполнено!
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={18} />
                                        Заполнить
                                    </>
                                )}
                            </button>
                        </div>
                        
                        {/* Сообщения об ошибках */}
                        {fetchError && (
                            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                                <div className="text-red-600 text-xs mt-0.5">⚠️</div>
                                <p className="text-xs text-red-700">{fetchError}</p>
                            </div>
                        )}

                        {/* Сообщение об успехе */}
                        {fetchSuccess && (
                            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                                <div className="text-green-600 text-xs mt-0.5">✓</div>
                                <p className="text-xs text-green-700 font-medium">Данные успешно загружены из DaData!</p>
                            </div>
                        )}
                    </div>

                    {/* КПП, ОГРН */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">КПП</label>
                            <input 
                                type="text" 
                                value={company.kpp || ''} 
                                onChange={e => onChange({ ...company, kpp: e.target.value })} 
                                placeholder="770701001"
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition font-mono text-slate-700" 
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">ОГРН</label>
                            <input 
                                type="text" 
                                value={company.ogrn || ''} 
                                onChange={e => onChange({ ...company, ogrn: e.target.value })} 
                                placeholder="1027700132195"
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition font-mono text-slate-700" 
                            />
                        </div>
                    </div>

                    {/* Юридический адрес */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Юридический адрес</label>
                        <textarea 
                            rows="2" 
                            value={company.legal_address || ''} 
                            onChange={e => onChange({ ...company, legal_address: e.target.value })} 
                            placeholder="г Москва, ул Примерная, д 1"
                            className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 text-sm text-slate-700 resize-none"
                        />
                    </div>

                    {/* Генеральный директор */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Генеральный директор</label>
                        <div className="relative">
                            <User className="absolute left-3 top-3.5 text-gray-400" size={16} />
                            <input 
                                type="text" 
                                value={company.director || ''} 
                                onChange={e => onChange({ ...company, director: e.target.value })} 
                                placeholder="Фамилия Имя Отчество"
                                className="w-full pl-9 pr-3 py-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition" 
                            />
                        </div>
                    </div>

                    {/* Банковские реквизиты */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">БИК банка</label>
                            <input 
                                type="text" 
                                value={company.bank_bik || ''} 
                                onChange={e => onChange({ ...company, bank_bik: e.target.value })} 
                                placeholder="044525225"
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition font-mono text-slate-700" 
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Название банка</label>
                            <input 
                                type="text" 
                                value={company.bank_name || ''} 
                                onChange={e => onChange({ ...company, bank_name: e.target.value })} 
                                placeholder="ПАО СБЕРБАНК"
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-slate-700" 
                            />
                        </div>
                    </div>

                    {/* СДЕЛКИ С ЭТОЙ КОМПАНИЕЙ */}
                    {company.id && (
                        <div className="border-t border-gray-200 pt-4">
                            <h3 className="text-sm font-bold text-gray-400 uppercase mb-3">
                                Сделки компании {companyDeals.length > 0 && `(${companyDeals.length})`}
                            </h3>
                            {loadingDeals ? (
                                <div className="text-center py-4 text-gray-400">Загрузка...</div>
                            ) : companyDeals.length === 0 ? (
                                <div className="text-center py-4 text-gray-400 text-sm">Нет сделок</div>
                            ) : (
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {companyDeals.map(deal => (
                                        <div key={deal.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                                            <div className="flex-1">
                                                <div className="font-medium text-slate-800 text-sm">{deal.contact_name || 'Без названия'}</div>
                                                <div className="text-xs text-gray-500">
                                                    {deal.stage_info?.name && (
                                                        <span className="inline-block px-2 py-0.5 rounded text-xs mr-2" style={{ backgroundColor: deal.stage_info.color + '20', color: deal.stage_info.color }}>
                                                            {deal.stage_info.name}
                                                        </span>
                                                    )}
                                                    {new Date(deal.created_at).toLocaleDateString('ru-RU')}
                                                </div>
                                            </div>
                                            {deal.value > 0 && (
                                                <div className="text-sm font-semibold text-green-600">
                                                    {Number(deal.value).toLocaleString('ru-RU')} ₽
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Разделитель */}
                    <div className="border-t border-gray-200 pt-4">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-bold text-gray-400 uppercase">Дополнительные поля</h3>
                            
                            {/* Кнопка добавления поля */}
                            {availableFields.length > 0 && (
                                <div className="relative">
                                    <button
                                        onClick={() => setShowFieldSelector(!showFieldSelector)}
                                        className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition flex items-center gap-2 text-sm font-semibold"
                                    >
                                        <Plus size={16} />
                                        Добавить поле
                                    </button>

                                    {/* Выпадающий список полей */}
                                    {showFieldSelector && (
                                        <div className="absolute right-0 mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-xl z-10 max-h-80 overflow-y-auto">
                                            <div className="p-2">
                                                {availableFields.map(field => (
                                                    <button
                                                        key={field.key}
                                                        onClick={() => addField(field.key)}
                                                        className="w-full text-left px-3 py-2 hover:bg-blue-50 rounded-lg transition text-sm text-slate-700 font-medium"
                                                    >
                                                        {field.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* ДОПОЛНИТЕЛЬНЫЕ ПОЛЯ */}
                        {visibleFields.length === 0 && (
                            <p className="text-sm text-gray-400 text-center py-4">
                                Нажмите "Добавить поле" чтобы показать дополнительную информацию
                            </p>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            {visibleFields.map(fieldKey => {
                                const field = ADDITIONAL_FIELDS.find(f => f.key === fieldKey);
                                if (!field) return null;

                                return (
                                    <div key={fieldKey} className="relative group">
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                                            {field.label}
                                            <button
                                                onClick={() => removeField(fieldKey)}
                                                className="opacity-0 group-hover:opacity-100 transition p-1 hover:bg-red-100 rounded text-red-500"
                                                title="Удалить поле"
                                            >
                                                <Minus size={12} />
                                            </button>
                                        </label>
                                        <input
                                            type={field.type || 'text'}
                                            value={company[fieldKey] || ''}
                                            onChange={e => onChange({ ...company, [fieldKey]: e.target.value })}
                                            placeholder={field.placeholder}
                                            autoComplete="one-time-code"
                                            className="w-full p-3 bg-white border border-gray-200 rounded-xl outline-none focus:border-blue-500 transition text-sm text-slate-700"
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Заметки (всегда внизу) */}
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Заметки / Описание</label>
                        <textarea 
                            rows="3" 
                            value={company.description || ''} 
                            onChange={e => onChange({ ...company, description: e.target.value })} 
                            placeholder="Дополнительная информация о компании..."
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 text-sm text-slate-600 resize-none"
                        />
                    </div>
                </div>

                {/* Футер */}
                <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-6 py-3 text-gray-500 font-bold hover:bg-gray-200 rounded-xl transition">Отмена</button>
                    <button
                        onClick={onSave}
                        disabled={isSaving}
                        className="px-8 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed shadow-lg shadow-blue-200 transform active:scale-95 transition flex items-center gap-2"
                    >
                        {isSaving && <Loader size={18} className="animate-spin" />}
                        {isSaving ? 'Сохранение...' : (company.id ? 'Сохранить изменения' : 'Создать компанию')}
                    </button>
                </div>
            </div>
        </div>
    );
};