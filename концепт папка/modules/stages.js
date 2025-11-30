export const Stages = {
    render(stages, deals, activeStageId, setStageCallback) {
        const container = document.getElementById('stages-container');
        if (!container) return;

        container.innerHTML = stages.map(stage => {
            const count = deals.filter(d => d.stage === stage.id).length;
            const isActive = stage.id === activeStageId;
            const activeClass = isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50';
            const borderStyle = `border-right: 4px solid ${stage.color}`;

            return `
            <div data-stage-id="${stage.id}" 
                 class="stage-item relative flex items-center justify-between w-full px-3 py-5 mb-1 transition-all rounded-l-lg cursor-pointer ${activeClass}"
                 style="${borderStyle}">
                <span class="font-medium text-sm">${stage.name}</span>
                ${count > 0 ? `<span class="text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full shadow-sm font-bold">${count}</span>` : ''}
            </div>`;
        }).join('');

        // Attach event listeners
        container.querySelectorAll('.stage-item').forEach(el => {
            el.addEventListener('click', () => {
                const stageId = el.getAttribute('data-stage-id');
                setStageCallback(stageId);
            });
        });
    }
};
