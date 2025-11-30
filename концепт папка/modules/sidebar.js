export const Sidebar = {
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

    render(activeMenuId, switchMenuCallback) {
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

            const isActive = item.id === activeMenuId;
            const activeClass = isActive
                ? 'active bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white';

            // We use a data attribute to handle clicks in the main app or attach listeners here
            // For simplicity, we'll attach a global click handler in the main app or use event delegation
            // But to keep it modular, let's return the string and let the main app handle delegation or attach listeners after render.
            // Actually, let's use a global function for now as per original code, or better, attach event listeners after render.
            // To stick to the "split" request, we'll keep the logic here but maybe expose a method to attach listeners?
            // Or just use the global APP.switchMenu for now to minimize breakage, but wait, we are refactoring.
            // Let's use a data-menu-id attribute.

            return `
            <div data-menu-id="${item.id}"
                class="menu-item flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${activeClass}">
                <i data-lucide="${item.icon}" class="w-[18px] h-[18px]"></i>
                <span class="text-sm font-medium flex-1">${item.label}</span>
                ${item.badge ? `<span class="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">${item.badge}</span>` : ''}
            </div>`;
        }).join('');

        nav.innerHTML = newDealBtn + itemsHtml;

        // Attach event listeners
        nav.querySelectorAll('.menu-item').forEach(el => {
            el.addEventListener('click', () => {
                const menuId = el.getAttribute('data-menu-id');
                switchMenuCallback(menuId, el);
            });
        });
    },

    updateActiveItem(element) {
        document.querySelectorAll('.menu-item').forEach(el => {
            el.classList.remove('active', 'bg-blue-600', 'text-white', 'shadow-lg', 'shadow-blue-600/30');
            el.classList.add('text-slate-400', 'hover:bg-slate-800', 'hover:text-white');
        });

        if (element) {
            element.classList.remove('text-slate-400', 'hover:bg-slate-800', 'hover:text-white');
            element.classList.add('active', 'bg-blue-600', 'text-white', 'shadow-lg', 'shadow-blue-600/30');
        }
    }
};
