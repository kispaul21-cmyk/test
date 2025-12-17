import React from 'react';
import { useDealsContext } from '../contexts/DealsContext';
import { useTasksContext } from '../contexts/TasksContext';
import TasksView from '../components/tasks/TasksView';

const TasksPage = ({ openCompanyCard, currentEmployee, stages: stagesFromApp }) => {
  const dealsContext = useDealsContext();
  const tasks = useTasksContext();

  // При создании задачи передаем creator_id для автодобавления участников
  const handleAddTask = (taskData) => {
    const dataWithCreator = typeof taskData === 'object'
      ? { ...taskData, creator_id: currentEmployee?.id }
      : taskData;
    return tasks.addTask(dataWithCreator, null, currentEmployee?.id);
  };

  // Используем stages из props (с assigned_to) или из context
  const stages = stagesFromApp || dealsContext.stages;

  return (
    <TasksView
      tasks={tasks.tasks}
      deals={dealsContext.deals}
      stages={stages}
      updateStage={dealsContext.updateStage}
      updateSubstage={dealsContext.updateSubstage}
      filter={tasks.taskFilter}
      setFilter={tasks.setTaskFilter}
      newTaskText={tasks.globalTaskText}
      setNewTaskText={tasks.setGlobalTaskText}
      addTask={handleAddTask}
      toggleTask={tasks.toggleTask}
      toggleSubtask={tasks.toggleSubtask}
      deleteTask={tasks.deleteTask}
      updateTaskDueDate={tasks.updateTaskDueDate}
      updateTaskAssignee={tasks.updateTaskAssignee}
      updateTaskPriority={tasks.updateTaskPriority}
      getTaskParticipants={tasks.getTaskParticipants}
      addTaskParticipant={tasks.addTaskParticipant}
      removeTaskParticipant={tasks.removeTaskParticipant}
      isSavingTask={tasks.isSaving}
      openCompanyCard={openCompanyCard}
      currentEmployee={currentEmployee}
    />
  );
};

export default TasksPage;
