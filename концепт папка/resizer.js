const Resizer = {
    init() {
        document.querySelectorAll('.resizer').forEach(resizer => {
            resizer.addEventListener('mousedown', (e) => {
                e.preventDefault();

                const targetId = resizer.getAttribute('data-target');
                const targetEl = document.getElementById(targetId);
                if (!targetEl) return;

                const direction = resizer.getAttribute('data-direction') || 'right';
                const startX = e.clientX;
                const startWidth = parseInt(window.getComputedStyle(targetEl).width, 10);

                resizer.classList.add('active');
                document.body.style.cursor = 'col-resize';

                const onMouseMove = (moveEvent) => {
                    const currentX = moveEvent.clientX;
                    let newWidth;

                    if (direction === 'right') {
                        newWidth = startWidth + (currentX - startX);
                    } else {
                        // Для левого ресайзера (правая панель): движение влево увеличивает ширину
                        newWidth = startWidth - (currentX - startX);
                    }

                    targetEl.style.width = `${newWidth}px`;
                };

                const onMouseUp = () => {
                    resizer.classList.remove('active');
                    document.body.style.cursor = '';
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                };

                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            });
        });
    }
};
