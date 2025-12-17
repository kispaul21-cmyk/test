import React, { useState, useEffect } from 'react';
import { CheckSquare, Wrench } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { getFontSizeClass } from '../../constants/fontSizes';
import { getCrmTools } from '../../constants/crmTools';

const CrmInfo = ({ selectedDeal, stages, updateStage, openCompanyCard, handleFileUpload, onOpenBigPage }) => {
  const [fontSize, setFontSize] = useState(localStorage.getItem('crmGlobalFontSize') || 'm');
  const [applyRightPanel, setApplyRightPanel] = useState(localStorage.getItem('crmApplyRightPanel') !== 'false');
  const [mainTab, setMainTab] = useState('tools');
  const [activeTool, setActiveTool] = useState(null);
  const [tools, setTools] = useState(() => getCrmTools());

  useEffect(() => {
    const handleFontChange = () => {
      setFontSize(localStorage.getItem('crmGlobalFontSize') || 'm');
      setApplyRightPanel(localStorage.getItem('crmApplyRightPanel') !== 'false');
    };
    window.addEventListener('fontSizeChanged', handleFontChange);
    return () => window.removeEventListener('fontSizeChanged', handleFontChange);
  }, []);

  useEffect(() => {
    const handleBigPageClose = () => setActiveTool(null);
    window.addEventListener('bigPageClosed', handleBigPageClose);
    return () => window.removeEventListener('bigPageClosed', handleBigPageClose);
  }, []);

  // Слушаем изменения инструментов из настроек
  useEffect(() => {
    const handleToolsChange = () => {
      setTools(getCrmTools());
    };
    window.addEventListener('crmToolsChanged', handleToolsChange);
    return () => window.removeEventListener('crmToolsChanged', handleToolsChange);
  }, []);

  const fontClass = applyRightPanel ? getFontSizeClass(fontSize) : 'text-sm';
  if (!selectedDeal) return null;

  const handleOpenTool = (toolId, icon, title) => {
    setActiveTool(toolId);
    onOpenBigPage && onOpenBigPage(toolId, icon, title);
  };

  // Получить компонент иконки по имени
  const getIconComponent = (iconName) => {
    return LucideIcons[iconName] || LucideIcons.Wrench;
  };

  // Фильтруем только включённые инструменты
  const enabledTools = tools.filter(t => t.enabled);

  return (
    <div className="w-full h-full bg-slate-900 border-l border-slate-700 flex flex-col">
      {/* Табы — 50px */}
      <div className="h-[50px] flex bg-slate-800 border-b border-slate-700">
        <button
          onClick={() => setMainTab('tools')}
          className={mainTab === 'tools' ? 'flex-1 px-3 text-sm font-bold border-b-2 border-blue-500 text-blue-400 bg-slate-900' : 'flex-1 px-3 text-sm font-bold border-b-2 border-transparent text-slate-500'}
        >
          <Wrench className="w-4 h-4 inline-block mr-2" />
          Инструменты
        </button>
        <button
          onClick={() => setMainTab('tasks')}
          className={mainTab === 'tasks' ? 'flex-1 px-3 text-sm font-bold border-b-2 border-blue-500 text-blue-400 bg-slate-900' : 'flex-1 px-3 text-sm font-bold border-b-2 border-transparent text-slate-500'}
        >
          <CheckSquare className="w-4 h-4 inline-block mr-2" />
          Задачи
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {mainTab === 'tools' && (
          <div className="p-3 space-y-2">
            {enabledTools.length === 0 ? (
              <div className="text-center text-slate-500 py-12 text-sm">
                <Wrench className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <div className="font-semibold">Нет инструментов</div>
                <div className="text-xs mt-1">Добавьте инструменты в Настройках</div>
              </div>
            ) : (
              enabledTools.map((tool) => {
                const IconComponent = getIconComponent(tool.icon);
                const isActive = activeTool === tool.id;

                return (
                  <button
                    key={tool.id}
                    onClick={() => handleOpenTool(tool.id, tool.icon, tool.title)}
                    className={`w-full p-4 rounded-lg text-left flex items-center gap-3 transition-all ${
                      isActive
                        ? 'border-2 text-white'
                        : 'bg-slate-800 border-2 border-slate-700 text-slate-300 hover:border-opacity-70'
                    }`}
                    style={{
                      backgroundColor: isActive ? `${tool.color}20` : undefined,
                      borderColor: isActive ? tool.color : undefined,
                      color: isActive ? tool.color : undefined,
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: tool.color }}
                    >
                      <IconComponent size={20} className="text-white" />
                    </div>
                    <span className={`font-semibold ${fontClass}`}>{tool.title}</span>
                  </button>
                );
              })
            )}
          </div>
        )}

        {mainTab === 'tasks' && (
          <div className="p-4">
            <div className="text-center text-slate-500 py-12 text-sm">
              <CheckSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <div className="font-semibold">Задачи</div>
              <div className="text-xs mt-1">Здесь будут задачи по сделке</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CrmInfo;
