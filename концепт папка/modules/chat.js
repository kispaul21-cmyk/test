export const Chat = {
    activeContext: null,
    activeFilter: null,

    renderMessages(messages, tasks, dealId, currentUserId = 'me') {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const dealMessages = messages.filter(m => m.dealId === dealId);
        const dealTasks = tasks.filter(t => t.dealId === dealId);

        if (dealMessages.length === 0 && dealTasks.length === 0) {
            container.innerHTML = `<div class="text-center text-gray-400 text-sm">Нет сообщений</div>`;
            return;
        }

        let html = '<div class="text-center text-xs text-gray-400 font-semibold mb-4">Сегодня</div>';

        // Tasks
        dealTasks.forEach(task => {
            const colorMap = {
                orange: 'border-orange-500 bg-orange-50',
                purple: 'border-purple-500 bg-purple-50',
                blue: 'border-blue-500 bg-blue-50'
            };
            const colorClass = colorMap[task.color] || 'border-blue-500 bg-blue-50';

            html += `
            <div class="task-card bg-white border-l-4 ${colorClass} rounded-lg shadow-sm max-w-md mb-4" data-task-id="${task.id}">
                <div class="p-3">
                    <div class="text-xs font-bold text-${task.color}-700 uppercase mb-1">Задача</div>
                    <div class="text-sm font-semibold text-slate-800">${task.title}</div>
                </div>
                <div class="flex border-t border-gray-100">
                    <button data-action="discuss" data-task-id="${task.id}" data-task-title="${task.title}" data-task-color="${task.color}" class="flex-1 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition">
                        Обсудить
                    </button>
                    <button class="flex-1 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition border-l border-gray-100">
                        Открыть
                    </button>
                </div>
            </div>`;
        });

        // Messages
        dealMessages.forEach(msg => {
            const task = tasks.find(t => t.id === msg.taskId);
            const isMe = msg.author === currentUserId;
            const alignClass = isMe ? 'justify-end' : 'justify-start';
            const bgClass = isMe ? 'bg-blue-50 text-slate-800 border border-blue-100' : 'bg-white border border-gray-200 text-slate-700';

            let tagHtml = '';
            if (task) {
                const tagColorMap = {
                    orange: 'bg-orange-100 text-orange-700 border-orange-200',
                    purple: 'bg-purple-100 text-purple-700 border-purple-200',
                    blue: 'bg-blue-100 text-blue-700 border-blue-200'
                };
                const tagClass = tagColorMap[task.color] || 'bg-blue-100 text-blue-700';

                tagHtml = `<div data-action="filter" data-task-id="${task.id}" data-task-title="${task.title}" class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded border ${tagClass} mb-1 cursor-pointer hover:opacity-80">
                    <i data-lucide="${task.icon || 'hash'}" class="w-3 h-3"></i>
                    ${task.title}
                </div><br>`;
            }

            html += `
            <div class="flex gap-2 items-end ${alignClass} message-row mb-3" data-task-id="${msg.taskId || ''}">
                ${!isMe ? `<div class="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0">${msg.authorName}</div>` : ''}
                <div class="flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-sm">
                    <div class="${bgClass} rounded-lg px-3 py-1.5 shadow-sm text-sm">
                        ${tagHtml}
                        <div>${msg.text}</div>
                    </div>
                    <div class="text-xs text-gray-400 mt-0.5 px-1">${msg.time}</div>
                </div>
                ${isMe ? `<div class="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">A</div>` : ''}
            </div>`;
        });

        container.innerHTML = html;
        container.scrollTop = container.scrollHeight;

        // Attach listeners
        container.querySelectorAll('[data-action="discuss"]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setContext(btn.dataset.taskId, btn.dataset.taskTitle, btn.dataset.taskColor);
            });
        });
        container.querySelectorAll('[data-action="filter"]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.filterByTask(btn.dataset.taskId, btn.dataset.taskTitle);
            });
        });

        if (window.lucide) window.lucide.createIcons();
    },

    renderQuickTasks(tasks, dealId) {
        const panel = document.getElementById('quick-tasks-panel');
        if (!panel) return;

        const dealTasks = tasks.filter(t => t.dealId === dealId);

        if (dealTasks.length === 0) {
            panel.classList.add('hidden');
            return;
        }

        panel.classList.remove('hidden');
        panel.innerHTML = dealTasks.map(task => {
            const deadlineClass = task.deadlineType === 'red' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700';

            return `
            <div class="task-row border-b border-gray-100 last:border-b-0" data-task-id="${task.id}">
                <div class="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50" data-action="toggle-accordion">
                    <div class="w-4 h-4 border-2 border-gray-300 rounded flex-shrink-0"></div>
                    <div class="flex-1 text-sm font-medium text-slate-700 truncate">${task.title}</div>
                    <div class="flex items-center gap-2">
                        ${task.attachments ? `<span class="text-xs text-gray-400 flex items-center gap-1"><i data-lucide="paperclip" class="w-3 h-3"></i>${task.attachments}</span>` : ''}
                        <button data-action="filter-task" data-task-id="${task.id}" data-task-title="${task.title}" class="p-1 hover:bg-blue-100 rounded text-gray-400 hover:text-blue-600 transition">
                            <i data-lucide="filter" class="w-3.5 h-3.5"></i>
                        </button>
                        <span class="text-xs font-bold px-2 py-0.5 rounded ${deadlineClass}">${task.deadline}</span>
                        <i data-lucide="chevron-right" class="w-4 h-4 text-gray-400 transition-transform task-chevron"></i>
                    </div>
                </div>
                ${task.subtasks.length > 0 ? `
                <div class="task-subtasks hidden bg-gray-50 px-4 py-2 pl-11 space-y-1">
                    ${task.subtasks.map(sub => `
                        <div class="flex items-center gap-2 text-sm text-gray-600 py-1">
                            <div class="w-3 h-3 border border-gray-300 rounded-sm flex-shrink-0"></div>
                            <span>${sub.text}</span>
                        </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>`;
        }).join('');

        // Listeners
        panel.querySelectorAll('[data-action="toggle-accordion"]').forEach(el => {
            el.addEventListener('click', (e) => {
                // Prevent toggling if filter button was clicked
                if (e.target.closest('[data-action="filter-task"]')) return;
                const row = el.closest('.task-row');
                this.toggleTaskAccordion(row);
            });
        });

        panel.querySelectorAll('[data-action="filter-task"]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.filterByTask(btn.dataset.taskId, btn.dataset.taskTitle);
            });
        });

        if (window.lucide) window.lucide.createIcons();
    },

    toggleTaskAccordion(row) {
        const subtasks = row.querySelector('.task-subtasks');
        const chevron = row.querySelector('.task-chevron');

        if (subtasks) {
            subtasks.classList.toggle('hidden');
        }
        if (chevron) {
            chevron.classList.toggle('rotate-90');
        }
    },

    setContext(taskId, taskName, taskColor) {
        this.activeContext = { taskId, taskName, taskColor };

        const bar = document.getElementById('sticky-context');
        const nameEl = document.getElementById('context-name');

        if (bar && nameEl) {
            bar.classList.remove('hidden');
            nameEl.textContent = taskName;
        }

        const input = document.getElementById('chat-input');
        if (input) input.focus();

        if (window.lucide) window.lucide.createIcons();
    },

    clearContext() {
        this.activeContext = null;
        const bar = document.getElementById('sticky-context');
        if (bar) bar.classList.add('hidden');
    },

    filterByTask(taskId, taskName) {
        this.activeFilter = taskId;

        const banner = document.getElementById('filter-banner');
        const nameEl = document.getElementById('filter-name');

        if (banner && nameEl) {
            banner.classList.remove('hidden');
            nameEl.textContent = taskName;
        }

        // Filter visibility
        const messages = document.querySelectorAll('.message-row, .task-card');
        messages.forEach(msg => {
            const msgTaskId = msg.getAttribute('data-task-id');
            if (msgTaskId === taskId || msgTaskId === '') {
                msg.style.display = '';
            } else {
                msg.style.display = 'none';
            }
        });

        if (window.lucide) window.lucide.createIcons();
    },

    resetFilter() {
        this.activeFilter = null;

        const banner = document.getElementById('filter-banner');
        if (banner) banner.classList.add('hidden');

        const messages = document.querySelectorAll('.message-row, .task-card');
        messages.forEach(msg => {
            msg.style.display = '';
        });
    },

    sendMessage(messages, dealId, currentUserId = 'me') {
        const input = document.getElementById('chat-input');
        if (!input) return null;

        const text = input.value.trim();
        if (!text) return null;

        const newMessage = {
            id: messages.length + 1,
            dealId: dealId,
            taskId: this.activeContext?.taskId || null,
            author: currentUserId,
            text: text,
            time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
            date: 'Сегодня'
        };

        input.value = '';
        return newMessage;
    }
};
