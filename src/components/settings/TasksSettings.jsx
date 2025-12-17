import { CustomSelect } from '../common';

const TasksSettings = ({ reminderTime, setReminderTime, soundEnabled, setSoundEnabled, showCompleted, setShowCompleted }) => (
    <div className="space-y-6">
        <div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Настройки задач</h2>
            <p className="text-sm text-gray-500">Управление напоминаниями и отображением задач</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
            {/* Reminder Time */}
            <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">Время напоминания по умолчанию</label>
                <CustomSelect
                    value={reminderTime}
                    onChange={setReminderTime}
                    options={[
                        { value: '15', label: 'За 15 минут' },
                        { value: '30', label: 'За 30 минут' },
                        { value: '60', label: 'За 1 час' },
                        { value: '180', label: 'За 3 часа' },
                        { value: '1440', label: 'За 1 день' }
                    ]}
                    className="w-full"
                />
            </div>

            {/* Sound Notifications */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-gray-700">Звуковые уведомления</h3>
                    <p className="text-xs text-gray-500 mt-1">Воспроизводить звук при напоминаниях</p>
                </div>
                <button
                    onClick={() => setSoundEnabled(!soundEnabled)}
                    className={`relative w-12 h-6 rounded-full transition ${soundEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${soundEnabled ? 'translate-x-6' : ''}`} />
                </button>
            </div>

            {/* Show Completed */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-gray-700">Показывать выполненные задачи</h3>
                    <p className="text-xs text-gray-500 mt-1">Отображать завершённые задачи в списке</p>
                </div>
                <button
                    onClick={() => setShowCompleted(!showCompleted)}
                    className={`relative w-12 h-6 rounded-full transition ${showCompleted ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${showCompleted ? 'translate-x-6' : ''}`} />
                </button>
            </div>
        </div>
    </div>
);

export default TasksSettings;
