export const Deals = {
    render(deals, activeStageId, activeDealId, loadDealCallback) {
        const container = document.getElementById('deals-container');
        if (!container) return;

        const currentDeals = deals.filter(deal => deal.stage === activeStageId);

        if (currentDeals.length === 0) {
            container.innerHTML = `<div class="p-8 text-center text-gray-400 text-sm">Нет сделок</div>`;
            return;
        }

        container.innerHTML = currentDeals.map(deal => {
            const isSelected = deal.id === activeDealId;
            const selectedClass = isSelected
                ? 'bg-blue-50 border-l-4 border-l-blue-500'
                : 'border-l-4 border-l-transparent hover:bg-gray-50 hover:border-l-gray-300';

            return `
            <div data-deal-id="${deal.id}" 
                 class="deal-item px-4 py-6 border-b border-gray-100 cursor-pointer transition-all group ${selectedClass}">
                <div class="font-bold text-sm text-slate-700 mb-1">${deal.title}</div>
                <div class="text-xs text-gray-500 mb-2">${deal.company}</div>
                <div class="flex items-center justify-between mt-3">
                    <span class="text-xs text-gray-400">${deal.date}</span>
                    ${deal.amount > 0 ? `<span class="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-md border border-green-100">${deal.amount.toLocaleString()} ₽</span>` : ''}
                </div>
            </div>`;
        }).join('');

        // Attach event listeners
        container.querySelectorAll('.deal-item').forEach(el => {
            el.addEventListener('click', () => {
                const dealId = parseInt(el.getAttribute('data-deal-id'));
                loadDealCallback(dealId);
            });
        });

        if (window.lucide) window.lucide.createIcons();
    }
};
