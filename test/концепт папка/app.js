const APP = {
    activeDealId: 1,
    activeStageId: 'neg',
    activeMenuId: 'crm',
    activeContext: null, // { taskId, taskName, taskClass }
    activeFilter: null, // taskId или null

    menuItems: [
        { id: 'crm', icon: 'layout-dashboard', label: 'CRM' },
        { id: 'tasks', icon: 'check-square', label: 'Задачи', badge: 3 },
        { id: 'invoices', icon: 'file-text', label: 'Счета' },
        { header: 'База' },
        { id: 'companies', icon: 'building-2', label: 'Компании' },
        { id: 'team', icon: 'users', label: 'Сотрудники' },
        { header: 'Система' },
        { id: 'analytics', icon: 'bar-chart-3', label: 'Аналитика' },
        { id: 'integrations', icon: 'puzzle', label: 'Интеграции' },
        { id: 'settings', icon: 'settings', label: 'Настройки' },
    ],

    init() {
        this.renderSidebar();
        this.renderStages();
        this.renderDeals();
        this.loadDeal(this.activeDealId);
        this.setupEventListeners();

        // Инициализация внешних модулей
        if (typeof Resizer !== 'undefined') Resizer.init();
        lucide.createIcons();
    },

    setupEventListeners() {
        const input = document.getElementById('chat-input');
        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
        }
    },

    // --- ОТРИСОВКА САЙДБАРА ---
    renderSidebar() {
        const nav = document.getElementById('sidebar-nav');
        if (!nav) return;

        const newDealBtn = `
            <div class="mb-4">
                <button onclick="alert('Модальное окно: Новая сделка')"
                    class="w-full bg-blue-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-blue-700 transition flex items-center justify-center gap-2 shadow-lg shadow-blue-900/50">
                    <i data-lucide="plus" class="w-[18px] h-[18px]"></i> Новая сделка
                </button>
            </div>`;

        const itemsHtml = this.menuItems.map(item => {
            if (item.header) {
                return `<div class="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 pt-4 pb-2">${item.header}</div>`;
            }

            const isActive = item.id === this.activeMenuId;
            const activeClass = isActive
                ? 'active bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white';

            return `
            <div onclick="APP.switchMenu('crm', this)"
                class="menu-item flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${activeClass}">
                <i data-lucide="${item.icon}" class="w-[18px] h-[18px]"></i>
                <span class="text-sm font-medium flex-1">${item.label}</span>
                ${item.badge ? `<span class="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">${item.badge}</span>` : ''}
            </div>`;
        }).join('');

        nav.innerHTML = newDealBtn + itemsHtml;
    },

    switchMenu(menuId, element) {
        document.querySelectorAll('.menu-item').forEach(el => {
            el.classList.remove('active', 'bg-blue-600', 'text-white', 'shadow-lg', 'shadow-blue-600/30');
            el.classList.add('text-slate-400', 'hover:bg-slate-800', 'hover:text-white');
        });

        if (element) {
            element.classList.remove('text-slate-400', 'hover:bg-slate-800', 'hover:text-white');
            element.classList.add('active', 'bg-blue-600', 'text-white', 'shadow-lg', 'shadow-blue-600/30');
        }
        console.log('Меню:', menuId);
    },

    // --- ОТРИСОВКА ВОРОНКИ ---
    renderStages() {
        const container = document.getElementById('stages-container');
        if (!container) return;

        container.innerHTML = DB.stages.map(stage => {
            const count = DB.deals.filter(d => d.stage === stage.id).length;
            const isActive = stage.id === this.activeStageId;
            const activeClass = isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50';
            const borderStyle = `border-right: 4px solid ${stage.color}`;

            return `
            <div onclick="APP.setStage('${stage.id}')" 
                 class="relative flex items-center justify-between w-full px-3 py-5 mb-1 transition-all rounded-l-lg cursor-pointer ${activeClass}"
                 style="${borderStyle}">
                <span class="font-medium text-sm">${stage.name}</span>
                ${count > 0 ? `<span class="text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full shadow-sm font-bold">${count}</span>` : ''}
            </div>`;
        }).join('');
    },

    // --- ОТРИСОВКА СПИСКА СДЕЛОК ---
    renderDeals() {
        const container = document.getElementById('deals-container');
        if (!container) return;

        const currentDeals = DB.deals.filter(deal => deal.stage === this.activeStageId);

        if (currentDeals.length === 0) {
            container.innerHTML = `<div class="p-8 text-center text-gray-400 text-sm">Нет сделок</div>`;
            return;
        }

        container.innerHTML = currentDeals.map(deal => {
            const isSelected = deal.id === this.activeDealId;
            const selectedClass = isSelected
                ? 'bg-blue-50 border-l-4 border-l-blue-500'
                : 'border-l-4 border-l-transparent hover:bg-gray-50 hover:border-l-gray-300';

            return `
            <div onclick="APP.loadDeal(${deal.id})" 
                 class="px-4 py-6 border-b border-gray-100 cursor-pointer transition-all group ${selectedClass}">
                <div class="font-bold text-sm text-slate-700 mb-1">${deal.title}</div>
                <div class="text-xs text-gray-500 mb-2">${deal.company}</div>
                <div class="flex items-center justify-between mt-3">
                    <span class="text-xs text-gray-400">${deal.date}</span>
                    ${deal.amount > 0 ? `<span class="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-md border border-green-100">${deal.amount.toLocaleString()} ₽</span>` : ''}
                </div>
            </div>`;
        }).join('');
        lucide.createIcons();
    },

    setStage(stageId) {
        this.activeStageId = stageId;
        this.renderStages();
        this.renderDeals();
    },

    loadDeal(id) {
        this.activeDealId = id;
        const deal = DB.deals.find(d => d.id === id);
        if (!deal) return;

        this.renderDeals();

        const titleEl = document.getElementById('chat-title');
        if (titleEl) titleEl.innerText = deal.title;

        const subtitleEl = document.getElementById('chat-subtitle');
        if (subtitleEl) {
            subtitleEl.style.opacity = '1';
            const stageNameEl = subtitleEl.querySelector('span:last-child');
            if (stageNameEl) stageNameEl.innerText = DB.stages.find(s => s.id === deal.stage)?.name || '...';
        }

        this.renderQuickTasks(id);
        this.renderMessages(id);
        this.renderInfoPanel(deal);
        lucide.createIcons();
    },

    // --- БЫСТРЫЕ ЗАДАЧИ ---
    renderQuickTasks(dealId) {
        const panel = document.getElementById('quick-tasks-panel');
        if (!panel) return;

        const tasks = DB.tasks.filter(t => t.dealId === dealId);

        if (tasks.length === 0) {
            panel.classList.add('hidden');
            return;
        }

        panel.classList.remove('hidden');
        panel.innerHTML = tasks.map(task => {
            const deadlineClass = task.deadlineType === 'red' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700';

            return `
            <div class="task-row border-b border-gray-100 last:border-b-0" data-task-id="${task.id}">
                <div class="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50" onclick="APP.toggleTaskAccordion('${task.id}')">
                    <div class="w-4 h-4 border-2 border-gray-300 rounded flex-shrink-0"></div>
                    <div class="flex-1 text-sm font-medium text-slate-700 truncate">${task.title}</div>
                    <div class="flex items-center gap-2">
                        ${task.attachments ? `<span class="text-xs text-gray-400 flex items-center gap-1"><i data-lucide="paperclip" class="w-3 h-3"></i>${task.attachments}</span>` : ''}
                        <button onclick="APP.filterByTask('${task.id}', '${task.title}'); event.stopPropagation();" class="p-1 hover:bg-blue-100 rounded text-gray-400 hover:text-blue-600 transition">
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

        lucide.createIcons();
    },

    toggleTaskAccordion(taskId) {
        const row = document.querySelector(`[data-task-id="${taskId}"]`);
        if (!row) return;

        const subtasks = row.querySelector('.task-subtasks');
        const chevron = row.querySelector('.task-chevron');

        if (subtasks) {
            subtasks.classList.toggle('hidden');
        }
        if (chevron) {
            chevron.classList.toggle('rotate-90');
        }
    },

    // --- СООБЩЕНИЯ ---
    renderMessages(dealId) {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const messages = DB.messages.filter(m => m.dealId === dealId);
        const tasks = DB.tasks.filter(t => t.dealId === dealId);

        if (messages.length === 0 && tasks.length === 0) {
            container.innerHTML = `<div class="text-center text-gray-400 text-sm">Нет сообщений</div>`;
            return;
        }

        let html = '<div class="text-center text-xs text-gray-400 font-semibold mb-4">Сегодня</div>';

        // Добавляем карточки задач
        tasks.forEach(task => {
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
                    <button onclick="APP.setContext('${task.id}', '${task.title}', '${task.color}')" class="flex-1 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition">
                        Обсудить
                    </button>
                    <button class="flex-1 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition border-l border-gray-100">
                        Открыть
                    </button>
                </div>
            </div>`;
        });

        // Добавляем сообщения
        messages.forEach(msg => {
            const task = DB.tasks.find(t => t.id === msg.taskId);
            const isMe = msg.author === 'me';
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

                tagHtml = `<div onclick="APP.filterByTask('${task.id}', '${task.title}')" class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded border ${tagClass} mb-1 cursor-pointer hover:opacity-80">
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
        lucide.createIcons();
    },

    // --- КОНТЕКСТ И ФИЛЬТРАЦИЯ ---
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

        lucide.createIcons();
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

        // Скрываем сообщения, не относящиеся к задаче
        const messages = document.querySelectorAll('.message-row, .task-card');
        messages.forEach(msg => {
            const msgTaskId = msg.getAttribute('data-task-id');
            if (msgTaskId === taskId || msgTaskId === '') {
                msg.style.display = '';
            } else {
                msg.style.display = 'none';
            }
        });

        lucide.createIcons();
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

    // --- ОТПРАВКА СООБЩЕНИЯ ---
    sendMessage() {
        const input = document.getElementById('chat-input');
        if (!input) return;

        const text = input.value.trim();
        if (!text) return;

        const newMessage = {
            id: DB.messages.length + 1,
            dealId: this.activeDealId,
            taskId: this.activeContext?.taskId || null,
            author: 'me',
            text: text,
            time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
            date: 'Сегодня'
        };

        DB.messages.push(newMessage);
        input.value = '';

        this.renderMessages(this.activeDealId);
    },

    // --- ПРАВАЯ ПАНЕЛЬ ---
    renderInfoPanel(deal) {
        const container = document.getElementById('info-content');
        if (!container) return;

        const htmlInfo = `
            <div id="tab-info" class="tab-content active space-y-6">
                <div class="bg-green-50 rounded-xl p-4 border border-green-100">
                    <div class="text-xs font-bold text-green-700 uppercase mb-1 opacity-70">Бюджет сделки</div>
                    <div class="text-2xl font-bold text-slate-800 flex items-baseline gap-1">
                        ${deal.amount.toLocaleString()} <span class="text-base text-gray-500 font-medium">₽</span>
                    </div>
                </div>
                <div class="space-y-4">
                    <div><label class="block text-xs text-gray-400 mb-1">Компания</label><div class="font-medium text-slate-700">${deal.company}</div></div>
                    <div><label class="block text-xs text-gray-400 mb-1">Дата</label><div class="text-sm font-medium text-slate-700">${deal.date}</div></div>
                </div>
            </div>`;

        const htmlFiles = `<div id="tab-files" class="tab-content hidden"><div class="text-center text-gray-400 py-4 text-sm">Нет файлов</div></div>`;
        const htmlHistory = `<div id="tab-history" class="tab-content hidden"><div class="text-center text-gray-400 py-4 text-sm">История пуста</div></div>`;

        container.innerHTML = htmlInfo + htmlFiles + htmlHistory;
        this.switchTab('info');
    },

    switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        const btn = document.getElementById('btn-' + tabName);
        if (btn) btn.classList.add('active');

        document.querySelectorAll('.tab-content').forEach(content => {
            content.style.display = 'none';
            content.classList.remove('active');
        });
        const activeContent = document.getElementById('tab-' + tabName);
        if (activeContent) {
            activeContent.style.display = 'block';
            activeContent.classList.add('active');
        }
    }
};

document.addEventListener('DOMContentLoaded', () => APP.init());