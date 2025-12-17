import React, { useState, useRef, useEffect } from 'react';

const ResizablePanel = ({ 
  children, 
  defaultWidth = 320,
  minWidth = 200, 
  maxWidth = 600,
  side = 'right', // 'left' или 'right' - с какой стороны ресайзер
  className = '',
  externalWidth = null // Внешняя ширина для синхронизации (например, при сворачивании)
}) => {
  const [width, setWidth] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [savedWidth, setSavedWidth] = useState(defaultWidth); // Сохраненная ширина до сворачивания
  const panelRef = useRef(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);
  const prevExternalWidthRef = useRef(externalWidth);

  // Синхронизация с внешней шириной
  useEffect(() => {
    const prevExternal = prevExternalWidthRef.current;
    const currentExternal = externalWidth;

    // Сворачивание: externalWidth стал не null
    if (prevExternal === null && currentExternal !== null) {
      setSavedWidth(width); // Сохраняем текущую ширину
      setWidth(currentExternal);
    }
    // Разворачивание: externalWidth стал null
    else if (prevExternal !== null && currentExternal === null) {
      setWidth(savedWidth); // Восстанавливаем сохраненную ширину
    }
    // Изменение externalWidth
    else if (currentExternal !== null && currentExternal !== width) {
      setWidth(currentExternal);
    }

    prevExternalWidthRef.current = currentExternal;
  }, [externalWidth]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizing) return;
      
      e.preventDefault();
      
      const deltaX = side === 'right' 
        ? startXRef.current - e.clientX  // Для правой панели - инвертируем
        : e.clientX - startXRef.current; // Для левой панели - обычное направление
      
      const newWidth = Math.min(
        Math.max(startWidthRef.current + deltaX, minWidth),
        maxWidth
      );
      
      setWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, minWidth, maxWidth, side]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
  };

  return (
    <div
      ref={panelRef}
      className={`relative flex-shrink-0 h-full ${className}`}
      style={{ width: `${width}px` }}
    >
      {children}
      
      {/* Ресайзер - вертикальная полоска для перетаскивания */}
      <div
        className={`absolute top-0 ${side === 'right' ? 'left-0 border-l' : 'right-0 border-r'} border-gray-200 bottom-0 w-1 cursor-col-resize hover:bg-blue-400/50 active:bg-blue-600 transition-colors z-50 group`}
        onMouseDown={handleMouseDown}
      >
        {/* Расширенная активная область для захвата */}
        <div className="absolute inset-y-0 -left-2 -right-2 cursor-col-resize" />
        
        {/* Точки посередине для визуального указания */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <div className="flex flex-col gap-1">
            <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
            <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
            <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResizablePanel;
