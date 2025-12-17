import React, { useState, useRef, useEffect } from 'react';
import { X, GripHorizontal } from 'lucide-react';

const TaskFilterPopup = ({ isOpen, onClose, filters, setFilters }) => {
    const [position, setPosition] = useState({ x: 100, y: 100 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const popupRef = useRef(null);

    // Handle mouse down on header (start drag)
    const handleMouseDown = (e) => {
        if (popupRef.current) {
            const rect = popupRef.current.getBoundingClientRect();
            setDragOffset({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            });
            setIsDragging(true);
        }
    };

    // Handle mouse move (dragging)
    useEffect(() => {
        const handleMouseMove = (e) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragOffset.x,
                    y: e.clientY - dragOffset.y
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragOffset]);

    // Reset filters
    const handleReset = () => {
        setFilters({
            status: 'all',
            deadline: 'all',
            priority: 'all'
        });
    };

    if (!isOpen) return null;

    // Radio option component
    const RadioOption = ({ name, value, currentValue, onChange, label }) => (
        <label className="flex items-center gap-2 cursor-pointer py-1 px-2 rounded hover:bg-gray-50 transition">
            <input
                type="radio"
                name={name}
                value={value}
                checked={currentValue === value}
                onChange={() => onChange(value)}
                className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">{label}</span>
        </label>
    );

    return (
        <div
            ref={popupRef}
            className="fixed bg-white rounded-xl shadow-2xl border border-gray-200 z-50 w-72"
            style={{
                left: position.x,
                top: position.y,
                cursor: isDragging ? 'grabbing' : 'default'
            }}
        >
            {/* Header - draggable */}
            <div
                className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200 rounded-t-xl cursor-grab active:cursor-grabbing"
                onMouseDown={handleMouseDown}
            >
                <div className="flex items-center gap-2">
                    <GripHorizontal size={16} className="text-gray-400" />
                    <span className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Фильтры</span>
                </div>
                <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600 transition p-1 hover:bg-gray-200 rounded"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-5 max-h-[400px] overflow-y-auto">
                {/* Status */}
                <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Статус</div>
                    <div className="space-y-1">
                        <RadioOption
                            name="status"
                            value="all"
                            currentValue={filters.status}
                            onChange={(v) => setFilters({ ...filters, status: v })}
                            label="Все"
                        />
                        <RadioOption
                            name="status"
                            value="new"
                            currentValue={filters.status}
                            onChange={(v) => setFilters({ ...filters, status: v })}
                            label="Новые"
                        />
                        <RadioOption
                            name="status"
                            value="in_progress"
                            currentValue={filters.status}
                            onChange={(v) => setFilters({ ...filters, status: v })}
                            label="В работе"
                        />
                        <RadioOption
                            name="status"
                            value="done"
                            currentValue={filters.status}
                            onChange={(v) => setFilters({ ...filters, status: v })}
                            label="Выполнены"
                        />
                    </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100"></div>

                {/* Deadline */}
                <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Срок</div>
                    <div className="space-y-1">
                        <RadioOption
                            name="deadline"
                            value="all"
                            currentValue={filters.deadline}
                            onChange={(v) => setFilters({ ...filters, deadline: v })}
                            label="Все"
                        />
                        <RadioOption
                            name="deadline"
                            value="today"
                            currentValue={filters.deadline}
                            onChange={(v) => setFilters({ ...filters, deadline: v })}
                            label="Сегодня"
                        />
                        <RadioOption
                            name="deadline"
                            value="tomorrow"
                            currentValue={filters.deadline}
                            onChange={(v) => setFilters({ ...filters, deadline: v })}
                            label="Завтра"
                        />
                        <RadioOption
                            name="deadline"
                            value="week"
                            currentValue={filters.deadline}
                            onChange={(v) => setFilters({ ...filters, deadline: v })}
                            label="Эта неделя"
                        />
                        <RadioOption
                            name="deadline"
                            value="overdue"
                            currentValue={filters.deadline}
                            onChange={(v) => setFilters({ ...filters, deadline: v })}
                            label="🔴 Просрочены"
                        />
                    </div>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100"></div>

                {/* Priority */}
                <div>
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Приоритет</div>
                    <div className="space-y-1">
                        <RadioOption
                            name="priority"
                            value="all"
                            currentValue={filters.priority}
                            onChange={(v) => setFilters({ ...filters, priority: v })}
                            label="Все"
                        />
                        <RadioOption
                            name="priority"
                            value="high"
                            currentValue={filters.priority}
                            onChange={(v) => setFilters({ ...filters, priority: v })}
                            label="🔴 Высокий"
                        />
                        <RadioOption
                            name="priority"
                            value="medium"
                            currentValue={filters.priority}
                            onChange={(v) => setFilters({ ...filters, priority: v })}
                            label="🟡 Средний"
                        />
                        <RadioOption
                            name="priority"
                            value="low"
                            currentValue={filters.priority}
                            onChange={(v) => setFilters({ ...filters, priority: v })}
                            label="🟢 Низкий"
                        />
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200 rounded-b-xl">
                <button
                    onClick={handleReset}
                    className="text-sm text-gray-500 hover:text-gray-700 transition"
                >
                    Сбросить
                </button>
                <button
                    onClick={onClose}
                    className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition"
                >
                    OK
                </button>
            </div>
        </div>
    );
};

export default TaskFilterPopup;
