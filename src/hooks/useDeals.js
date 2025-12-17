import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { supabase } from '../supabase';
import { detectSpecialType } from '../utils/progressUtils';
import { TimelineService } from '../services/TimelineService';

export function useDeals() {
  const [deals, setDeals] = useState([]);
  const [stages, setStages] = useState([]);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [activeStageId, setActiveStageId] = useState(1);
  const [activeSubstageId, setActiveSubstageId] = useState(null);
  const [isStagesCollapsed, setIsStagesCollapsed] = useState(false);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  const [newDealData, setNewDealData] = useState({ title: '', company: '', stage: 1 });
  const [isSaving, setIsSaving] = useState(false);

  // Фильтр по ответственному (для персональной воронки)
  const [filterEmployeeId, setFilterEmployeeId] = useState(null);
  const [filterEmployeeRole, setFilterEmployeeRole] = useState(null);

  // Initial fetch
  useEffect(() => {
    fetchStages();
    fetchDeals();
  }, []);

  // Listen for deal edit event
  useEffect(() => {
    const handleDealEdit = (event) => {
      const deal = event.detail;
      setNewDealData({
        title: deal.title,
        company: deal.company_name || '',
        stage: deal.stage,
        selectedCompanyId: deal.company_id,
        dealId: deal.id,
        deal_type: deal.deal_type || 'server',
        value: deal.value || '',
        paid_amount: deal.paid_amount || '',
        contact_name: deal.contact_name || '',
        contact_position: deal.contact_position || '',
        contact_email: deal.contact_email || '',
        contact_phone: deal.contact_phone || '',
        comment: deal.comment || ''
      });
      setIsDealModalOpen(true);
    };

    window.addEventListener('openDealEdit', handleDealEdit);
    return () => window.removeEventListener('openDealEdit', handleDealEdit);
  }, []);

  // Listen for deal updated event (from InfoPanel, etc.)
  useEffect(() => {
    const handleDealUpdated = async (event) => {
      const updates = event.detail;
      if (!updates?.id) return;

      // Обновляем локально selectedDeal
      if (selectedDeal && selectedDeal.id === updates.id) {
        setSelectedDeal(prev => ({ ...prev, ...updates }));
      }

      // Обновляем в списке deals
      setDeals(prev => prev.map(d =>
        d.id === updates.id ? { ...d, ...updates } : d
      ));
    };

    window.addEventListener('dealUpdated', handleDealUpdated);
    return () => window.removeEventListener('dealUpdated', handleDealUpdated);
  }, [selectedDeal]);

  const fetchStages = async () => {
    try {
      const { data, error } = await supabase
        .from('crm_stages')
        .select('*')
        .order('position', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        setStages(data);
        if (!data.find(s => s.id === activeStageId)) {
          setActiveStageId(data[0].id);
        }
      }
    } catch (error) {
      toast.error('Ошибка загрузки этапов');
    }
  };

  const fetchDeals = async () => {
    try {
      const { data, error } = await supabase
        .from('crm_deals')
        .select(`
          *,
          core_companies (
            id,
            name,
            inn
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const dealsWithCompanyName = (data || []).map(deal => ({
        ...deal,
        company_name: deal.core_companies?.name || null,
        company_inn: deal.core_companies?.inn || null
      }));

      setDeals(dealsWithCompanyName);
    } catch (error) {
      toast.error('Ошибка загрузки сделок');
    }
  };

  // Вспомогательная функция для добавления участника сделки
  const addDealParticipant = async (dealId, employeeId, role) => {
    if (!dealId || !employeeId) return;

    try {
      // Проверяем, не добавлен ли уже
      const { data: existing } = await supabase
        .from('crm_deal_participants')
        .select('id')
        .eq('deal_id', dealId)
        .eq('employee_id', employeeId)
        .maybeSingle();

      if (existing) return; // Уже участник

      // Получаем данные сотрудника для поля name
      const { data: employee } = await supabase
        .from('core_employees')
        .select('first_name, last_name')
        .eq('id', employeeId)
        .single();

      const employeeName = employee
        ? `${employee.first_name} ${employee.last_name || ''}`.trim()
        : `Сотрудник #${employeeId}`;

      await supabase
        .from('crm_deal_participants')
        .insert([{ deal_id: dealId, employee_id: employeeId, name: employeeName, role }]);
    } catch (error) {
      // Игнорируем ошибку "no rows returned" от single()
      if (error.code !== 'PGRST116') {
        console.error('Ошибка добавления участника:', error);
      }
    }
  };

  const saveNewDeal = async (companies, fetchCompanies, creatorEmployeeId = null) => {
    if (!newDealData.title) {
      toast.error('Введите название сделки');
      return;
    }

    setIsSaving(true);

    try {
      let companyId = null;

      if (newDealData.selectedCompanyId) {
        companyId = newDealData.selectedCompanyId;
      }
      else if (newDealData.dadataCompany) {
        const dadataData = newDealData.dadataCompany;

        const { data, error } = await supabase
          .from('core_companies')
          .insert([{
            name: dadataData.name,
            inn: dadataData.inn,
            kpp: dadataData.kpp,
            ogrn: dadataData.ogrn,
            okpo: dadataData.okpo,
            okved: dadataData.okved,
            legal_address: dadataData.legal_address,
            postal_code: dadataData.postal_code,
            director: dadataData.director,
            director_post: dadataData.director_post,
            phone: dadataData.phone,
            email: dadataData.email,
            website: dadataData.website,
            status: dadataData.status,
            registration_date: dadataData.registration_date,
            capital: dadataData.capital,
            employee_count: dadataData.employee_count,
            full_name: dadataData.full_name,
            short_name: dadataData.short_name,
            opf: dadataData.opf,
            bank_bik: dadataData.bank_bik,
            bank_name: dadataData.bank_name,
          }])
          .select();

        if (error) throw error;
        if (data) companyId = data[0].id;
        fetchCompanies?.();
      }
      else if (newDealData.company) {
        const existing = companies.find(
          c => c.name.toLowerCase() === newDealData.company.toLowerCase()
        );

        if (existing) {
          companyId = existing.id;
        } else {
          const { data, error } = await supabase
            .from('core_companies')
            .insert([{ name: newDealData.company }])
            .select();

          if (error) throw error;
          if (data) companyId = data[0].id;
          fetchCompanies?.();
        }
      }

      if (newDealData.dealId) {
        const updateData = {
          title: newDealData.title,
          stage: newDealData.stage,
          company_id: companyId,
          deal_type: newDealData.deal_type || 'server',
          value: newDealData.value ? Number(newDealData.value) : null,
          paid_amount: newDealData.paid_amount ? Number(newDealData.paid_amount) : null,
          contact_name: newDealData.contact_name || null,
          contact_position: newDealData.contact_position || null,
          contact_email: newDealData.contact_email || null,
          contact_phone: newDealData.contact_phone || null,
          comment: newDealData.comment || null
        };

        const { error } = await supabase
          .from('crm_deals')
          .update(updateData)
          .eq('id', newDealData.dealId);

        if (error) throw error;

        await fetchDeals();

        const { data: updatedDeal } = await supabase
          .from('crm_deals')
          .select('*, core_companies(name, inn)')
          .eq('id', newDealData.dealId)
          .single();

        if (updatedDeal) {
          const dealWithCompanyName = {
            ...updatedDeal,
            company_name: updatedDeal.core_companies?.name || null,
            company_inn: updatedDeal.core_companies?.inn || null
          };
          setSelectedDeal(dealWithCompanyName);
        }

        setIsDealModalOpen(false);
        setNewDealData({ title: '', company: '', stage: stages[0]?.id || 1 });
        toast.success('Сделка обновлена');
      } else {
        const dealData = {
          title: newDealData.title,
          stage: newDealData.stage,
          company_id: companyId,
          deal_type: newDealData.deal_type || 'server',
          value: newDealData.value ? Number(newDealData.value) : null,
          paid_amount: newDealData.paid_amount ? Number(newDealData.paid_amount) : null,
          responsible_id: creatorEmployeeId || null,
          contact_name: newDealData.contact_name || null,
          contact_position: newDealData.contact_position || null,
          contact_email: newDealData.contact_email || null,
          contact_phone: newDealData.contact_phone || null,
          comment: newDealData.comment || null
        };

        const { data: createdDeal, error } = await supabase
          .from('crm_deals')
          .insert([dealData])
          .select()
          .single();

        if (error) throw error;

        // Автоматически добавляем создателя сделки как участника
        if (createdDeal && creatorEmployeeId) {
          await addDealParticipant(createdDeal.id, creatorEmployeeId, 'Создатель');
        }

        // Логируем создание сделки в timeline
        if (createdDeal) {
          await TimelineService.dealCreated(createdDeal.id, createdDeal.title, creatorEmployeeId);
        }

        // Автоматически добавляем ответственного за этап
        if (createdDeal) {
          const dealStage = stages.find(s => s.id === createdDeal.stage);
          if (dealStage?.assigned_to && dealStage.assigned_to !== creatorEmployeeId) {
            await addDealParticipant(createdDeal.id, dealStage.assigned_to, 'Ответственный за этап');
          }
        }

        await fetchDeals();
        setActiveStageId(Number(newDealData.stage));

        // Автоматически выбираем созданную сделку
        if (createdDeal) {
          const { data: fullDeal } = await supabase
            .from('crm_deals')
            .select('*, core_companies(name, inn)')
            .eq('id', createdDeal.id)
            .single();

          if (fullDeal) {
            setSelectedDeal({
              ...fullDeal,
              company_name: fullDeal.core_companies?.name || null,
              company_inn: fullDeal.core_companies?.inn || null
            });
          }
        }

        setIsDealModalOpen(false);
        setNewDealData({ title: '', company: '', stage: stages[0]?.id || 1 });
        toast.success('Сделка создана');
      }
    } catch (error) {
      toast.error('Ошибка сохранения сделки');
    } finally {
      setIsSaving(false);
    }
  };

  const updateStage = async (dealId, sid, currentEmployeeId = null) => {
    try {
      // Получаем текущий этап сделки для логирования
      const currentDeal = deals.find(d => d.id === dealId) || selectedDeal;
      const oldStage = stages.find(s => s.id === currentDeal?.stage);
      const newStage = stages.find(s => s.id === sid);

      // Простое обновление этапа
      const updateData = { stage: sid, substage: null };

      const { data, error } = await supabase
        .from('crm_deals')
        .update(updateData)
        .eq('id', dealId)
        .select();

      if (error) {
        console.error('Ошибка обновления этапа:', error);
        throw error;
      }

      console.log('Этап обновлён:', data);

      // Логируем смену этапа в timeline
      await TimelineService.stageChange(
        dealId,
        oldStage?.name || 'Неизвестно',
        newStage?.name || 'Неизвестно',
        currentEmployeeId
      );

      await fetchDeals();
      if (selectedDeal && selectedDeal.id === dealId) {
        setSelectedDeal({ ...selectedDeal, ...updateData });
      }
      setActiveStageId(Number(sid));
      toast.success('Этап изменён');
    } catch (error) {
      console.error('updateStage FULL error:', JSON.stringify(error, null, 2));
      console.error('Error props:', {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        status: error?.status
      });
      toast.error('Ошибка: ' + (error?.message || error?.code || JSON.stringify(error)));
    }
  };

  const updateSubstage = async (dealId, substageId) => {
    try {
      const { error } = await supabase
        .from('crm_deals')
        .update({ substage: substageId })
        .eq('id', dealId);

      if (error) throw error;

      await fetchDeals();
      if (selectedDeal && selectedDeal.id === dealId) {
        setSelectedDeal({ ...selectedDeal, substage: substageId });
      }
    } catch (error) {
      toast.error('Ошибка смены под-этапа');
    }
  };

  const deleteDeal = async (dealId) => {
    if (!confirm('Вы уверены, что хотите удалить эту сделку?')) return;

    try {
      const { error } = await supabase
        .from('crm_deals')
        .delete()
        .eq('id', dealId);

      if (error) throw error;

      if (selectedDeal?.id === dealId) {
        setSelectedDeal(null);
      }
      fetchDeals();
      toast.success('Сделка удалена');
    } catch (error) {
      toast.error('Не удалось удалить сделку');
    }
  };

  // Фильтрация сделок по ответственному, этапу и под-этапу
  const currentDeals = deals.filter(deal => {
    // Фильтр по ответственному (только для не-админов)
    // Админы и head_of_sales видят все сделки
    const isAdminRole = filterEmployeeRole === 'admin' || filterEmployeeRole === 'head_of_sales';
    if (filterEmployeeId && !isAdminRole) {
      if (deal.responsible_id !== filterEmployeeId) return false;
    }

    if (deal.stage !== activeStageId) return false;
    // Если выбран под-этап - фильтруем по нему
    if (activeSubstageId !== null) {
      return deal.substage === activeSubstageId;
    }
    return true;
  });

  // Функция для установки текущего сотрудника (для фильтрации)
  const setCurrentEmployee = (employee) => {
    setFilterEmployeeId(employee?.id || null);
    setFilterEmployeeRole(employee?.role || null);
  };

  return {
    // State
    deals,
    stages,
    selectedDeal,
    setSelectedDeal,
    activeStageId,
    setActiveStageId,
    activeSubstageId,
    setActiveSubstageId,
    isStagesCollapsed,
    setIsStagesCollapsed,
    isDealModalOpen,
    setIsDealModalOpen,
    newDealData,
    setNewDealData,
    isSaving,
    currentDeals,
    filterEmployeeId,
    filterEmployeeRole,
    // Actions
    fetchDeals,
    fetchStages,
    saveNewDeal,
    updateStage,
    updateSubstage,
    deleteDeal,
    setCurrentEmployee
  };
}
