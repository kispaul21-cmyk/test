import React, { useEffect } from 'react';
import toast from 'react-hot-toast';
import { useDealsContext } from '../contexts/DealsContext';
import { useTasksContext } from '../contexts/TasksContext';
import { useMessages } from '../hooks/useMessages';
import CrmView from '../components/crm/CrmView';
import { DealModal } from '../components/modals/Modals';

const DealsPage = ({ companies, fetchCompanies, openCompanyCard, currentUserId, currentEmployee }) => {
  const deals = useDealsContext();
  const tasks = useTasksContext();
  const messages = useMessages(deals.selectedDeal?.id);

  // Устанавливаем фильтр по текущему сотруднику для персональной воронки
  useEffect(() => {
    if (currentEmployee) {
      deals.setCurrentEmployee(currentEmployee);
    }
  }, [currentEmployee?.id, currentEmployee?.role]);

  // Wrapper functions
  const handleSaveNewDeal = () => {
    deals.saveNewDeal(companies, fetchCompanies, currentEmployee?.id);
  };

  const handleDealDataChange = (newData) => {
    deals.setNewDealData(newData);
  };

  // При создании задачи передаем creator_id для автодобавления участников
  const handleAddTask = async (taskData) => {
    // Добавляем creator_id в taskData
    const dataWithCreator = typeof taskData === 'object'
      ? { ...taskData, creator_id: currentEmployee?.id }
      : taskData;
    await tasks.addTask(dataWithCreator, messages.fetchMessages, currentEmployee?.id);
    // Обновляем участников после добавления
    if (taskData.dealId || taskData.deal_id) {
      messages.fetchParticipants(taskData.dealId || taskData.deal_id);
    }
  };
  const handleSendMessage = () => messages.sendMessage(deals.selectedDeal?.id, tasks.fetchTasks);
  const handleEditMessage = (messageId, newText) => messages.editMessage(messageId, newText, deals.selectedDeal?.id);
  const handleDeleteMessage = (messageId) => messages.deleteMessage(messageId, deals.selectedDeal?.id);
  const handleAddParticipant = (dealId, name, role) => messages.addParticipant(dealId, name, role);
  const handleDeleteParticipant = (participantId) => messages.deleteParticipant(participantId, deals.selectedDeal?.id);
  const handleFileUpload = () => toast('Функция загрузки файлов в разработке', { icon: '📁' });

  // Computed
  const dealTasks = deals.selectedDeal ? tasks.tasks.filter(t => t.deal_id === deals.selectedDeal.id) : [];

  return (
    <>
      <CrmView
        stages={deals.stages}
        deals={deals.deals}
        activeStageId={deals.activeStageId}
        setActiveStageId={deals.setActiveStageId}
        activeSubstageId={deals.activeSubstageId}
        setActiveSubstageId={deals.setActiveSubstageId}
        isStagesCollapsed={deals.isStagesCollapsed}
        setIsStagesCollapsed={deals.setIsStagesCollapsed}
        selectedDeal={deals.selectedDeal}
        setSelectedDeal={deals.setSelectedDeal}
        chatStream={messages.messages}
        currentDeals={deals.currentDeals}
        tasks={tasks.tasks}
        dealTasks={dealTasks}
        addTask={handleAddTask}
        toggleTask={tasks.toggleTask}
        editTask={tasks.editTask}
        toggleSubtask={tasks.toggleSubtask}
        deleteTask={tasks.deleteTask}
        quickTaskText={tasks.quickTaskText}
        setQuickTaskText={tasks.setQuickTaskText}
        newMessage={messages.newMessage}
        setNewMessage={messages.setNewMessage}
        sendMessage={handleSendMessage}
        replyTo={messages.replyTo}
        setReplyTo={messages.setReplyTo}
        openCompanyCard={openCompanyCard}
        updateStage={deals.updateStage}
        updateSubstage={deals.updateSubstage}
        handleFileUpload={handleFileUpload}
        editMessage={handleEditMessage}
        deleteMessage={handleDeleteMessage}
        forwardMessage={messages.forwardMessage}
        currentUserId={currentUserId}
        deleteDeal={deals.deleteDeal}
        participants={messages.participants}
        addParticipant={handleAddParticipant}
        deleteParticipant={handleDeleteParticipant}
        currentEmployee={currentEmployee}
        // Функции для участников задач
        getTaskParticipants={tasks.getTaskParticipants}
        addTaskParticipant={tasks.addTaskParticipant}
        removeTaskParticipant={tasks.removeTaskParticipant}
        updateTaskAssignee={tasks.updateTaskAssignee}
        updateTaskPriority={tasks.updateTaskPriority}
        updateTaskDueDate={tasks.updateTaskDueDate}
      />

      <DealModal
        isOpen={deals.isDealModalOpen}
        onClose={() => deals.setIsDealModalOpen(false)}
        data={deals.newDealData}
        onChange={handleDealDataChange}
        onSave={handleSaveNewDeal}
        stages={deals.stages}
        companies={companies}
        isSaving={deals.isSaving}
      />
    </>
  );
};

export default DealsPage;
