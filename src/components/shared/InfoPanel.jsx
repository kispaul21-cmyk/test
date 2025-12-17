import { useState, useEffect } from 'react';
import { User, Phone, Mail, Edit, Building2, Plus, X, Users, Calendar, BarChart3, Tag, MessageSquare, DollarSign, Send } from 'lucide-react';
import { CustomSelect } from '../common';
import { supabase } from '../../supabase';
import toast from 'react-hot-toast';

const InfoPanel = ({
  selectedDeal,
  stages,
  updateStage,
  openCompanyCard,
  participants = [],
  addParticipant,
  deleteParticipant,
  employees = [],
  currentEmployee
}) => {
  const isAdmin = currentEmployee?.role === 'admin';
  const currentStage = stages.find(s => s.id === selectedDeal?.stage);
  const isAssignedToStage = currentStage?.assigned_to &&
    String(currentStage.assigned_to) === String(currentEmployee?.id);
  const canEditDeal = isAdmin || !currentStage?.assigned_to || isAssignedToStage;

  const [deletingId, setDeletingId] = useState(null);
  const [dealTags, setDealTags] = useState([]);
  const [globalTags, setGlobalTags] = useState([]);
  const [showTagDropdown, setShowTagDropdown] = useState(false);

  // Pending ответственный (для кнопки "Отправить")
  const [pendingResponsibleId, setPendingResponsibleId] = useState(null);

  // Загрузка глобальных меток
  useEffect(() => {
    const loadGlobalTags = async () => {
      const { data, error } = await supabase
        .from('crm_tags')
        .select('*')
        .order('position', { ascending: true });
      if (!error && data) {
        setGlobalTags(data);
      }
    };
    loadGlobalTags();
  }, []);

  // Загрузка меток сделки (с JOIN на tags)
  useEffect(() => {
    const loadDealTags = async () => {
      if (!selectedDeal?.id) return;
      const { data, error } = await supabase
        .from('crm_deal_tags')
        .select('id, tag_id, crm_tags(id, name, color)')
        .eq('deal_id', selectedDeal.id);
      if (!error && data) {
        // Преобразуем в удобный формат
        setDealTags(data.map(dt => ({
          dealTagId: dt.id,
          tagId: dt.tag_id,
          name: dt.crm_tags?.name,
          color: dt.crm_tags?.color
        })).filter(t => t.name)); // Фильтруем записи без связанной метки
      }
    };
    loadDealTags();
  }, [selectedDeal?.id]);

  // Сброс pending ответственного при смене сделки
  useEffect(() => {
    setPendingResponsibleId(null);
  }, [selectedDeal?.id]);

  useEffect(() => {
    if (deletingId && !participants.some(p => p.id === deletingId)) {
      setDeletingId(null);
    }
  }, [participants, deletingId]);

  if (!selectedDeal) return null;

  const handleDeleteParticipant = async (participantId) => {
    if (deletingId) return;
    setDeletingId(participantId);
    await new Promise(resolve => setTimeout(resolve, 300));
    await deleteParticipant(participantId, selectedDeal.id);
  };

  // Добавить метку к сделке
  const addTagToDeal = async (tagId) => {
    // Проверяем, не добавлена ли уже
    if (dealTags.some(t => t.tagId === tagId)) return;

    const { data, error } = await supabase
      .from('crm_deal_tags')
      .insert([{ deal_id: selectedDeal.id, tag_id: tagId }])
      .select('id, tag_id, crm_tags(id, name, color)');

    if (!error && data?.[0]) {
      const dt = data[0];
      setDealTags([...dealTags, {
        dealTagId: dt.id,
        tagId: dt.tag_id,
        name: dt.crm_tags?.name,
        color: dt.crm_tags?.color
      }]);
    }
    setShowTagDropdown(false);
  };

  // Удалить метку со сделки
  const removeTagFromDeal = async (dealTagId) => {
    const { error } = await supabase.from('crm_deal_tags').delete().eq('id', dealTagId);
    if (!error) {
      setDealTags(dealTags.filter(t => t.dealTagId !== dealTagId));
    }
  };

  const formatCurrency = (value) => {
    if (!value) return '0 ₽';
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Вычисляемые поля
  const daysInDeal = selectedDeal.created_at
    ? Math.floor((new Date() - new Date(selectedDeal.created_at)) / (1000 * 60 * 60 * 24))
    : 0;

  const paidAmount = selectedDeal.paid_amount || 0;
  const totalAmount = selectedDeal.value || 0;
  const paidPercent = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;
  const remainingAmount = totalAmount - paidAmount;

  // Ответственный (из participants или responsible_id)
  const responsible = selectedDeal.responsible_id
    ? employees.find(e => e.id === selectedDeal.responsible_id)
    : null;

  // Обновить ответственного (передать сделку)
  const updateResponsible = async (employeeId) => {
    const { error } = await supabase
      .from('crm_deals')
      .update({ responsible_id: employeeId || null })
      .eq('id', selectedDeal.id);
    if (!error) {
      // Обновляем локально через window event (как updateStage)
      window.dispatchEvent(new CustomEvent('dealUpdated', { detail: { id: selectedDeal.id, responsible_id: employeeId } }));
      // Уведомление о передаче
      const newResponsible = employees.find(e => e.id === employeeId);
      if (newResponsible) {
        toast.success(`Сделка передана: ${newResponsible.first_name} ${newResponsible.last_name || ''}`.trim());
      } else {
        toast.success('Ответственный снят');
      }
    } else {
      toast.error('Ошибка передачи сделки');
    }
  };

  return (
    <div className="p-4 space-y-3 overflow-y-auto h-full">

      {/* Верхняя строка: Ответственный + Этап */}
      <div className="flex gap-3">
        {/* Ответственный */}
        <div className="flex-1 flex items-center gap-2 p-3 bg-white rounded-xl border border-gray-200">
          <div className="w-6 h-6 rounded-md bg-blue-100 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <span className="text-[12px] font-medium text-slate-700 uppercase tracking-wide">Ответственный</span>
          <div className="ml-auto flex items-center gap-2">
            <CustomSelect
              value={pendingResponsibleId ?? selectedDeal.responsible_id ?? ''}
              onChange={(value) => {
                const newId = value ? parseInt(value) : null;
                // Если выбрали того же - сбрасываем pending
                if (newId === selectedDeal.responsible_id) {
                  setPendingResponsibleId(null);
                } else {
                  setPendingResponsibleId(newId);
                }
              }}
              options={[
                { value: '', label: 'Не назначен' },
                ...employees.map(emp => ({
                  value: emp.id,
                  label: `${emp.first_name} ${emp.last_name || ''}`.trim()
                }))
              ]}
              size="sm"
              className="w-36"
              disabled={!canEditDeal}
            />
            {/* Кнопка Отправить */}
            {pendingResponsibleId !== null && pendingResponsibleId !== selectedDeal.responsible_id && (
              <button
                onClick={() => {
                  updateResponsible(pendingResponsibleId);
                  setPendingResponsibleId(null);
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-lg transition whitespace-nowrap"
              >
                Отправить
              </button>
            )}
          </div>
        </div>

        {/* Этап сделки */}
        <div className="flex-1 flex items-center gap-2 p-3 bg-white rounded-xl border border-gray-200">
          <div className="w-6 h-6 rounded-md bg-purple-100 flex items-center justify-center">
            <BarChart3 className="w-3.5 h-3.5 text-purple-600" />
          </div>
          <span className="text-[12px] font-medium text-slate-700 uppercase tracking-wide">Этап</span>
          <div className="ml-auto">
            <CustomSelect
              value={selectedDeal.stage || ''}
              onChange={(value) => updateStage && updateStage(selectedDeal.id, parseInt(value), currentEmployee?.id)}
              options={stages.map(stage => ({
                value: stage.id,
                label: stage.name,
                color: stage.color
              }))}
              size="sm"
              className="w-64"
              disabled={!canEditDeal}
            />
          </div>
        </div>
      </div>

      {/* Hero: Сделка + Компания */}
      <div className="p-4 bg-gradient-to-br from-slate-50 via-white to-slate-50 rounded-xl border border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-[14px] shadow-lg shadow-orange-200 flex-shrink-0">
            {selectedDeal.company_name?.slice(0, 2)?.toUpperCase() || selectedDeal.title?.slice(0, 2)?.toUpperCase() || 'СД'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[14px] font-bold text-slate-800 truncate">{selectedDeal.title || '—'}</h3>
            <p className="text-[12px] text-slate-700 mt-0.5 truncate">
              {selectedDeal.company_name && (
                <button
                  onClick={() => openCompanyCard && openCompanyCard(selectedDeal.company_id)}
                  className="hover:text-blue-600 transition-colors"
                >
                  {selectedDeal.company_name}
                </button>
              )}
              {selectedDeal.company_inn && ` · ИНН ${selectedDeal.company_inn}`}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg text-[12px] font-medium">
              {daysInDeal} дней
            </span>
          </div>
        </div>
      </div>

      {/* Финансы: Сумма + Оплата */}
      <div className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-[12px] text-emerald-600 font-medium uppercase tracking-wide">Сумма сделки</div>
              <div className="text-[18px] font-bold text-slate-800">{formatCurrency(totalAmount)}</div>
            </div>
            {selectedDeal.margin_percent && (
              <>
                <div className="w-px h-10 bg-emerald-200"></div>
                <div className="text-[12px]">
                  <span className="text-slate-700 font-medium">Маржа</span>
                  <div className="font-bold text-emerald-600">{selectedDeal.margin_percent}%</div>
                </div>
              </>
            )}
          </div>
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-200">
            <DollarSign className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Прогресс оплаты */}
        {totalAmount > 0 && (
          <div className="pt-3 border-t border-emerald-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12px] text-slate-700 font-medium">Оплата</span>
              <span className="text-[12px] font-bold text-green-600">
                {formatCurrency(paidAmount)} <span className="text-slate-700 font-medium">/ {formatCurrency(totalAmount)}</span>
              </span>
            </div>
            <div className="h-2 bg-white/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all"
                style={{ width: `${paidPercent}%` }}
              ></div>
            </div>
            <div className="flex justify-between mt-1.5 text-[12px] text-slate-700 font-medium">
              <span>{paidPercent}%</span>
              <span>Остаток: {formatCurrency(remainingAmount)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Контактное лицо */}
      {(selectedDeal.contact_name || selectedDeal.contact_phone || selectedDeal.contact_email) && (
        <div className="p-4 bg-white rounded-xl border border-gray-200">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-md bg-emerald-100 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <span className="text-[12px] font-medium text-slate-700 uppercase tracking-wide">Контактное лицо</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-bold text-[12px] shadow flex-shrink-0">
                {selectedDeal.contact_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'КЛ'}
              </div>
              <div>
                <div className="text-[14px] font-medium text-slate-800">{selectedDeal.contact_name || '—'}</div>
                {selectedDeal.contact_position && (
                  <div className="text-[12px] text-slate-700">{selectedDeal.contact_position}</div>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {selectedDeal.contact_phone && (
                <a
                  href={`tel:${selectedDeal.contact_phone}`}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-[14px] text-gray-700 font-medium transition"
                >
                  <Phone className="w-4 h-4 text-gray-500" />
                  Позвонить
                </a>
              )}
              {selectedDeal.contact_email && (
                <a
                  href={`mailto:${selectedDeal.contact_email}`}
                  className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg text-[14px] text-gray-700 font-medium transition"
                >
                  <Mail className="w-4 h-4 text-gray-500" />
                  Написать
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Участники — горизонтально с именами */}
      <div className="p-4 bg-white rounded-xl border border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-orange-100 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-orange-600" />
            </div>
            <span className="text-[12px] font-medium text-slate-700 uppercase tracking-wide">Участники</span>
          </div>
          <CustomSelect
            value=""
            onChange={(value) => {
              if (value) {
                addParticipant(selectedDeal.id, Number(value), '');
              }
            }}
            options={[
              { value: '', label: '+ Добавить' },
              ...employees
                .filter(e => e.status !== 'inactive')
                .filter(e => !participants.some(p => p.employee?.id === e.id))
                .map(emp => ({
                  value: emp.id,
                  label: `${emp.first_name} ${emp.last_name || ''}`.trim()
                }))
            ]}
            size="sm"
            className="w-36"
          />
        </div>

        {participants.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {participants.map((participant, idx) => {
              const firstName = participant.employee?.first_name || participant.name?.split(' ')[0] || 'Н';
              const lastName = participant.employee?.last_name || participant.name?.split(' ')[1] || '';
              const shortName = `${firstName} ${lastName ? lastName[0] + '.' : ''}`.trim();
              const avatarUrl = participant.employee?.avatar_url;
              const colors = [
                'from-blue-500 to-indigo-600',
                'from-pink-500 to-rose-500',
                'from-amber-400 to-orange-500',
                'from-teal-400 to-cyan-500'
              ];

              return (
                <div
                  key={participant.id}
                  className="flex items-center gap-2 px-3 py-2 bg-gray-50 hover:bg-gray-100 rounded-lg transition cursor-default"
                  title={participant.role || ''}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={shortName}
                      className="w-10 h-10 rounded-full object-cover shadow"
                    />
                  ) : (
                    <div
                      className={`w-10 h-10 rounded-full bg-gradient-to-br ${colors[idx % 4]} flex items-center justify-center text-white text-[12px] font-bold shadow`}
                    >
                      {firstName[0]?.toUpperCase()}
                    </div>
                  )}
                  <span className="text-[14px] font-medium text-slate-800">{shortName}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <span className="text-[12px] text-slate-500">Нет участников</span>
        )}
      </div>

      {/* Метки + Источник */}
      <div className="p-4 bg-white rounded-xl border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-violet-100 flex items-center justify-center">
                <Tag className="w-3.5 h-3.5 text-violet-600" />
              </div>
              <span className="text-[12px] font-medium text-slate-700 uppercase tracking-wide">Метки</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {dealTags.map(tag => (
                <span
                  key={tag.dealTagId}
                  className="group px-2.5 py-1 rounded text-[12px] font-medium text-white flex items-center gap-1"
                  style={{ backgroundColor: tag.color }}
                >
                  {tag.name}
                  <button
                    onClick={() => removeTagFromDeal(tag.dealTagId)}
                    className="opacity-0 group-hover:opacity-100 transition ml-0.5 hover:bg-white/20 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {/* Кнопка добавления с выпадающим списком */}
              <div className="relative">
                <button
                  onClick={() => setShowTagDropdown(!showTagDropdown)}
                  className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-500 rounded text-[12px] font-medium transition"
                >
                  +
                </button>

                {showTagDropdown && (
                  <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                    {globalTags.filter(gt => !dealTags.some(dt => dt.tagId === gt.id)).length === 0 ? (
                      <div className="px-3 py-2 text-[12px] text-slate-700">
                        Все метки добавлены
                      </div>
                    ) : (
                      globalTags
                        .filter(gt => !dealTags.some(dt => dt.tagId === gt.id))
                        .map(tag => (
                          <button
                            key={tag.id}
                            onClick={() => addTagToDeal(tag.id)}
                            className="w-full px-3 py-2 text-left text-[12px] hover:bg-gray-50 flex items-center gap-2"
                          >
                            <div
                              className="w-3 h-3 rounded-full flex-shrink-0"
                              style={{ backgroundColor: tag.color }}
                            />
                            <span className="truncate">{tag.name}</span>
                          </button>
                        ))
                    )}
                    {globalTags.length === 0 && (
                      <div className="px-3 py-2 text-[12px] text-slate-700">
                        Создайте метки в настройках
                      </div>
                    )}
                  </div>
                )}
              </div>

              {selectedDeal.source && (
                <>
                  <div className="w-px h-5 bg-gray-200 mx-1"></div>
                  <span className="text-[12px] text-slate-700">
                    Источник: <strong className="text-slate-700">{selectedDeal.source}</strong>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

      {/* Заметка */}
      {selectedDeal.comment && (
        <div className="p-4 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-xl border border-yellow-200">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-md bg-yellow-400 flex items-center justify-center shadow">
                <MessageSquare className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-[12px] font-medium text-yellow-700 uppercase tracking-wide">Заметка</span>
            </div>
            <button className="text-[12px] text-yellow-700 hover:text-yellow-800 font-medium">Редактировать</button>
          </div>
          <p className="text-[14px] text-slate-700 leading-relaxed whitespace-pre-wrap">
            {selectedDeal.comment}
          </p>
        </div>
      )}

      {/* Кнопка редактирования */}
      {canEditDeal && (
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('openDealEdit', { detail: selectedDeal }))}
          className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-[14px] transition flex items-center justify-center gap-2 shadow-lg hover:shadow-xl"
        >
          <Edit className="w-4 h-4" />
          Редактировать сделку
        </button>
      )}
    </div>
  );
};

export default InfoPanel;
