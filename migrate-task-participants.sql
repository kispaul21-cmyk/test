-- Добавляем исполнителей существующих задач как участников
INSERT INTO operations_general_task_participants (task_id, employee_id, role)
SELECT id, assignee_id, 'assignee'
FROM operations_general_tasks
WHERE assignee_id IS NOT NULL
ON CONFLICT (task_id, employee_id) DO NOTHING;
