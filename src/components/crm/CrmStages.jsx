import { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Filter, Search, UserPlus, Target, MessageSquare, FileText, Handshake, Trophy, XCircle, Clock, Star, LayoutGrid } from 'lucide-react';
import { getIconByName, getSavedStageIcons } from '../../constants/stageIcons';

// Конвертация HEX в RGB строку для rgba()
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`
    : '107,114,128';
};

// Маппинг иконок для этапов воронки (по ключевым словам в названии или по порядку)
// Используется как fallback если иконка не выбрана в настройках
const getDefaultStageIcon = (stageName, index, totalStages) => {
  const name = stageName.toLowerCase();

  // По ключевым словам
  if (name.includes('новы') || name.includes('лид') || name.includes('входящ')) return UserPlus;
  if (name.includes('квалиф') || name.includes('оценк')) return Target;
  if (name.includes('перегов') || name.includes('общен') || name.includes('контакт')) return MessageSquare;
  if (name.includes('предлож') || name.includes('кп') || name.includes('презент')) return FileText;
  if (name.includes('договор') || name.includes('соглаш') || name.includes('подпис')) return Handshake;
  if (name.includes('выигр') || name.includes('успех') || name.includes('закрыт') && name.includes('выигр')) return Trophy;
  if (name.includes('проигр') || name.includes('отказ') || name.includes('закрыт') && name.includes('проигр')) return XCircle;
  if (name.includes('ожидан') || name.includes('паuz') || name.includes('отложен')) return Clock;

  // По позиции в воронке (если не нашли по названию)
  const position = index / Math.max(totalStages - 1, 1);
  if (position <= 0.2) return UserPlus;
  if (position <= 0.4) return Target;
  if (position <= 0.6) return MessageSquare;
  if (position <= 0.8) return FileText;
  return Star;
};

// Отдельный компонент для кнопки этапа воронки для чистоты кода
const StageButton = ({ stage, dealCount, totalSum, isActive, onClick, StageIcon, hasSubstages, onToggleExpand, isSpecial, specialType }) => {
  // Стили для специальных этапов (Успешно/Проиграно)
  const getSpecialStyles = () => {
    if (!isSpecial) return {};
    if (specialType === 'won') {
      return {
        bgActive: 'bg-green-50',
        countBg: 'bg-green-100 text-green-700',
        sumColor: 'text-green-600'
      };
    }
    if (specialType === 'lost') {
      return {
        bgActive: 'bg-red-50',
        countBg: 'bg-red-100 text-red-700',
        sumColor: 'text-gray-400'
      };
    }
    return {};
  };

  const specialStyles = getSpecialStyles();

  const buttonClasses = `item-row h-[50px] relative flex items-center gap-2.5 w-full px-3 border-b border-gray-100 text-left hover:bg-gray-100 transition-colors ${
    isActive
      ? isSpecial ? specialStyles.bgActive : 'stage-active'
      : ''
  }`;

  // Стили для цветной полоски справа
  const borderStyle = {
    borderRight: `3px solid ${stage.color || '#E5E7EB'}`
  };

  return (
    <button
      onClick={onClick}
      className={buttonClasses}
      style={borderStyle}
    >
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        {/* Иконка в box'е */}
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            hasSubstages ? 'cursor-pointer shadow-sm' : ''
          }`}
          style={{
            background: hasSubstages
              ? `linear-gradient(135deg, ${stage.color || '#6B7280'}20, ${stage.color || '#6B7280'}40)`
              : `rgba(${hexToRgb(stage.color || '#6B7280')}, 0.1)`
          }}
          onClick={hasSubstages ? onToggleExpand : undefined}
        >
          <StageIcon size={16} style={{ color: stage.color || '#6B7280' }} />
        </div>
        <div className={`font-medium text-sm ${isActive && !isSpecial ? 'font-semibold text-slate-800' : 'text-slate-700'}`}>
          {stage.name}
        </div>
      </div>
      {/* Сумма и счётчик */}
      <div className="flex items-center">
        {totalSum > 0 && (
          <span className={`text-xs mr-1 ${isSpecial && specialType === 'won' ? 'text-green-600 font-medium' : isSpecial ? specialStyles.sumColor : 'text-gray-400'}`}>
            {formatSum(totalSum)}
          </span>
        )}
        {dealCount > 0 && (
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
            isSpecial ? specialStyles.countBg : 'bg-gray-100 text-gray-600'
          }`}>
            {dealCount}
          </span>
        )}
      </div>
    </button>
  );
};

// Форматирование суммы (1000000 → 1M, 1500000 → 1.5M)
const formatSum = (sum) => {
  if (!sum) return '';
  if (sum >= 1000000) {
    const m = sum / 1000000;
    return m % 1 === 0 ? `${m}M` : `${m.toFixed(1)}M`;
  }
  if (sum >= 1000) {
    const k = sum / 1000;
    return k % 1 === 0 ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return sum.toString();
};

// Компонент для свернутого состояния
const CollapsedStageButton = ({ dealCount, onClick }) => {
  // В свернутом состоянии цветная полоска не нужна
  return (
    <button 
      onClick={onClick}
      className="w-full h-[48px] flex items-center justify-center text-xs font-bold bg-white hover:bg-gray-100 transition-colors p-3 rounded-l-lg cursor-pointer"
    >
      {dealCount}
    </button>
  );
};

const CrmStages = ({
  stages, deals, activeStageId, setActiveStageId, activeSubstageId, setActiveSubstageId,
  isCollapsed, setIsCollapsed, setSelectedDeal,
  stagesSearchQuery, setStagesSearchQuery, onFilterClick, hideHeader = false, searchInDeals = false
}) => {
  // Сохранённые иконки этапов из localStorage
  const [savedIcons, setSavedIcons] = useState(getSavedStageIcons());

  // Состояние раскрытых этапов (для под-этапов)
  const [expandedStages, setExpandedStages] = useState({});

  // Группировка этапов
  const mainStages = (stages || []).filter(s => !s.is_substage);
  const getSubstages = (parentId) => (stages || []).filter(s => s.parent_id === parentId);

  // Определить тип финального этапа по названию
  const detectSpecialType = (stageName) => {
    const name = stageName.toLowerCase();
    if (name.includes('успеш') || name.includes('выигр') || name.includes('won') || name.includes('закрыт') && name.includes('выигр')) return 'won';
    if (name.includes('проигр') || name.includes('отказ') || name.includes('lost') || name.includes('закрыт') && name.includes('проигр')) return 'lost';
    return null;
  };

  // Разделяем этапы на обычные и финальные (Успешно/Проиграно)
  const regularStages = mainStages.filter(s => !detectSpecialType(s.name));
  const finalStages = mainStages.filter(s => detectSpecialType(s.name));

  // Общая сумма всех сделок
  const totalDealsSum = (deals || []).reduce((sum, d) => sum + (d.value || 0), 0);

  // Статистика для блока (Активных / Конверсия / В работе)
  const finalStageIds = finalStages.map(s => s.id);
  const activeDeals = (deals || []).filter(d => !finalStageIds.includes(d.stage));
  const activeDealsCount = activeDeals.length;
  const activeDealsSum = activeDeals.reduce((sum, d) => sum + (d.value || 0), 0);

  // Конверсия: успешные / всего * 100
  const wonStageForStats = finalStages.find(s => detectSpecialType(s.name) === 'won');
  const wonDealsCount = wonStageForStats
    ? (deals || []).filter(d => d.stage === wonStageForStats.id).length
    : 0;
  const totalDealsCount = (deals || []).length;
  const conversionRate = totalDealsCount > 0
    ? Math.round((wonDealsCount / totalDealsCount) * 100)
    : 0;

  const toggleExpand = (stageId, e) => {
    e.stopPropagation();
    setExpandedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  useEffect(() => {
    // Обновление иконок при изменении в настройках
    const handleIconsChange = () => {
      setSavedIcons(getSavedStageIcons());
    };

    window.addEventListener('stageIconsChanged', handleIconsChange);
    return () => {
      window.removeEventListener('stageIconsChanged', handleIconsChange);
    };
  }, []);

  // Получить иконку для этапа (сохранённая или default)
  const getStageIcon = (stage, index, totalStages) => {
    // Если есть сохранённая иконка - используем её
    const savedIconName = savedIcons[stage.id];
    if (savedIconName) {
      return getIconByName(savedIconName);
    }
    // Иначе определяем по названию/позиции
    return getDefaultStageIcon(stage.name, index, totalStages);
  };

  // Поиск по названию этапа И по сделкам внутри этапа
  const getMatchingDealsInStage = (stageId) => {
    if (!stagesSearchQuery || !searchInDeals) return [];
    const query = stagesSearchQuery.toLowerCase();
    const result = (deals || []).filter(d =>
      d.stage === stageId &&
      (d.title.toLowerCase().includes(query) ||
       (d.company_name && d.company_name.toLowerCase().includes(query)))
    );
    return result;
  };

  // Фильтруем только основные этапы (не под-этапы)
  const filteredStages = mainStages.filter(stage => {
    if (!stagesSearchQuery) return true;
    const query = stagesSearchQuery.toLowerCase();
    // Показать этап если название совпадает
    if (stage.name.toLowerCase().includes(query)) return true;
    // Или если внутри есть совпадающие сделки
    if (searchInDeals) {
      const matchingDeals = getMatchingDealsInStage(stage.id);
      if (matchingDeals.length > 0) return true;
    }
    return false;
  });

  return (
    <div className={`${isCollapsed ? 'w-16' : 'w-full'} h-full bg-white ${!hideHeader ? 'border-r border-gray-200' : ''} flex flex-col transition-all duration-300 relative z-20`}>
      {/* Шапка - фиксированная высота (скрывается если hideHeader=true) */}
      {!hideHeader && (
        <div className="border-b border-gray-100 h-[100px] flex-shrink-0">
          <div className="h-[50px] flex items-center justify-between px-4">
            {!isCollapsed && <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Воронка</span>}
            <div className="flex items-center gap-1">
              {!isCollapsed && (
                <button
                  onClick={onFilterClick}
                  className="p-1 hover:bg-gray-100 rounded text-slate-400"
                  title="Фильтры"
                >
                  <Filter size={16} />
                </button>
              )}
              <button onClick={() => setIsCollapsed(!isCollapsed)} className="p-1 hover:bg-gray-100 rounded text-slate-400">
                {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
              </button>
            </div>
          </div>
          {!isCollapsed && (
            <div className="h-[50px] flex items-center px-4 gap-2">
              <Search size={16} className="text-gray-400" />
              <input
                type="text"
                placeholder="Поиск..."
                value={stagesSearchQuery}
                onChange={(e) => setStagesSearchQuery(e.target.value)}
                className="w-full outline-none text-sm"
              />
            </div>
          )}
        </div>
      )}

      {/* Статистика — 50px */}
      {!isCollapsed && (
        <div className="h-[50px] flex items-center px-2 gap-2 border-b border-gray-100 bg-gray-50 flex-shrink-0">
          <div className="flex-1 bg-white rounded-lg p-1 text-center border border-gray-100">
            <div className="text-base font-bold text-slate-800">{activeDealsCount}</div>
            <div className="text-[10px] text-gray-600 uppercase">Активных</div>
          </div>
          <div className="flex-1 bg-white rounded-lg p-1 text-center border border-gray-100">
            <div className="text-base font-bold text-emerald-600">{conversionRate}%</div>
            <div className="text-[10px] text-gray-600 uppercase">Конверсия</div>
          </div>
          <div className="flex-1 bg-white rounded-lg p-1 text-center border border-gray-100">
            <div className="text-base font-bold text-blue-600">{formatSum(activeDealsSum) || '0'}</div>
            <div className="text-[10px] text-gray-600 uppercase">В работе</div>
          </div>
        </div>
      )}

      {/* Список этапов */}
      <div className="flex-1 overflow-y-auto flex flex-col justify-start">
        {/* Все сделки - вверху */}
        {!isCollapsed && !stagesSearchQuery && (
          <button
            onClick={() => { setActiveStageId(null); setActiveSubstageId?.(null); setSelectedDeal(null); }}
            className={`item-row h-[50px] relative flex items-center gap-2.5 w-full px-3 border-b border-gray-100 text-left ${
              activeStageId === null ? 'stage-active' : ''
            }`}
            style={{ borderRight: '3px solid #6B7280' }}
          >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(107,114,128,0.1)' }}
              >
                <LayoutGrid size={16} className="text-gray-500" />
              </div>
              <div className={`font-medium text-sm ${activeStageId === null ? 'font-semibold text-slate-800' : 'text-slate-700'}`}>
                Все сделки
              </div>
            </div>
            <div className="flex items-center">
              {totalDealsSum > 0 && (
                <span className="text-xs text-gray-400 mr-1">{formatSum(totalDealsSum)}</span>
              )}
              <span className="bg-gray-100 text-gray-600 text-xs font-bold px-1.5 py-0.5 rounded">
                {(deals || []).length}
              </span>
            </div>
          </button>
        )}

        {/* Обычные этапы (не финальные) */}
        {regularStages.map((stage, index) => {
          const substages = getSubstages(stage.id);
          const hasSubstages = substages.length > 0;
          const isExpanded = expandedStages[stage.id];

          // Счётчик и сумма основного этапа
          const stageDeals = (deals || []).filter(d => d.stage === stage.id);
          const dealCount = stageDeals.length;
          const totalSum = stageDeals.reduce((sum, d) => sum + (d.value || 0), 0);

          const isActive = activeStageId === stage.id;
          const matchingDeals = searchInDeals ? getMatchingDealsInStage(stage.id) : [];
          const StageIcon = getStageIcon(stage, index, regularStages.length);

          return (
            <div key={stage.id}>
              {!isCollapsed ? (
                <>
                  <StageButton
                    stage={stage}
                    dealCount={dealCount}
                    totalSum={totalSum}
                    isActive={isActive}
                    onClick={() => { setActiveStageId(stage.id); setActiveSubstageId?.(null); setSelectedDeal(null); }}
                    StageIcon={StageIcon}
                    hasSubstages={hasSubstages}
                    onToggleExpand={(e) => toggleExpand(stage.id, e)}
                  />

                  {/* Под-этапы с анимацией */}
                  {hasSubstages && (
                    <div
                      className="border-l-2 ml-4 overflow-hidden transition-all duration-300 ease-in-out"
                      style={{
                        borderLeftColor: stage.color,
                        maxHeight: isExpanded ? `${substages.length * 50}px` : '0px',
                        opacity: isExpanded ? 1 : 0,
                        transform: isExpanded ? 'translateY(0)' : 'translateY(-10px)'
                      }}
                    >
                      {[...substages].reverse().map((sub, idx) => {
                        const subDealCount = (deals || []).filter(d => d.stage === stage.id && d.substage === sub.id).length;
                        const isSubActive = activeSubstageId === sub.id;
                        // Процент: верхний (idx=0 после reverse) = 100%, нижний = малый %
                        const progressPct = substages.length > 1
                          ? Math.round(((substages.length - idx) / substages.length) * 100)
                          : 100;
                        return (
                          <button
                            key={sub.id}
                            onClick={() => { setActiveStageId(stage.id); setActiveSubstageId?.(sub.id); setSelectedDeal(null); }}
                            className={`w-full py-2 px-4 text-left text-sm font-medium hover:bg-gray-100 flex justify-between items-center transition-all duration-200 ${
                              isSubActive ? 'bg-blue-50 text-blue-700' : 'text-slate-700'
                            }`}
                            style={{ transitionDelay: isExpanded ? `${idx * 50}ms` : '0ms' }}
                          >
                            <span className="flex-1">{sub.name}</span>
                            <span className="text-xs text-gray-400 mr-2">{progressPct}%</span>
                            {subDealCount > 0 && (
                              <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{subDealCount}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Найденные сделки */}
                  {matchingDeals.length > 0 && (
                    <div className="bg-gray-50 border-b border-gray-100">
                      {matchingDeals.slice(0, 3).map(deal => (
                        <div
                          key={deal.id}
                          onClick={() => { setActiveStageId(stage.id); setSelectedDeal(deal); }}
                          className="px-4 py-2 text-xs cursor-pointer hover:bg-gray-100 border-l-2"
                          style={{ borderLeftColor: stage.color || '#E5E7EB' }}
                        >
                          <div className="font-medium text-slate-700 truncate">{deal.title}</div>
                          {deal.company_name && <div className="text-gray-400 truncate">{deal.company_name}</div>}
                        </div>
                      ))}
                      {matchingDeals.length > 3 && (
                        <div className="px-4 py-1 text-xs text-gray-400">+{matchingDeals.length - 3} ещё...</div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <CollapsedStageButton dealCount={dealCount} onClick={() => { setActiveStageId(stage.id); setSelectedDeal(null); }} />
              )}
            </div>
          );
        })}

        {/* Разделитель перед финальными этапами */}
        {!isCollapsed && (
          <div className="h-px bg-gray-200 my-1 mx-3"></div>
        )}

        {/* Финальные этапы: Успешно и Проиграно (муляж если нет в базе) */}
        {!isCollapsed && (() => {
          // Считаем сделки для финальных этапов
          const wonStage = finalStages.find(s => detectSpecialType(s.name) === 'won');
          const lostStage = finalStages.find(s => detectSpecialType(s.name) === 'lost');

          const wonDeals = wonStage
            ? (deals || []).filter(d => d.stage === wonStage.id)
            : [];
          const lostDeals = lostStage
            ? (deals || []).filter(d => d.stage === lostStage.id)
            : [];

          const wonCount = wonDeals.length;
          const wonSum = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);
          const lostCount = lostDeals.length;
          const lostSum = lostDeals.reduce((sum, d) => sum + (d.value || 0), 0);

          const isWonActive = wonStage && activeStageId === wonStage.id;
          const isLostActive = lostStage && activeStageId === lostStage.id;

          return (
            <>
              {/* Успешно */}
              <button
                onClick={() => {
                  if (wonStage) {
                    setActiveStageId(wonStage.id);
                    setActiveSubstageId?.(null);
                    setSelectedDeal(null);
                  }
                }}
                className={`item-row h-11 flex items-center gap-2.5 w-full px-3 border-b border-gray-100 text-left ${
                  isWonActive ? 'bg-green-50' : ''
                }`}
                style={{ borderRight: '3px solid #22C55E' }}
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(34,197,94,0.1)' }}
                  >
                    <Trophy size={16} className="text-green-500" />
                  </div>
                  <div className={`font-medium text-sm ${isWonActive ? 'font-semibold text-green-700' : 'text-slate-700'}`}>
                    Успешно
                  </div>
                </div>
                <div className="flex items-center">
                  {wonSum > 0 && (
                    <span className="text-xs text-green-600 font-medium mr-1">{formatSum(wonSum)}</span>
                  )}
                  {wonCount > 0 && (
                    <span className="bg-green-100 text-green-700 text-xs font-bold px-1.5 py-0.5 rounded">
                      {wonCount}
                    </span>
                  )}
                </div>
              </button>

              {/* Проиграно */}
              <button
                onClick={() => {
                  if (lostStage) {
                    setActiveStageId(lostStage.id);
                    setActiveSubstageId?.(null);
                    setSelectedDeal(null);
                  }
                }}
                className={`item-row h-11 flex items-center gap-2.5 w-full px-3 text-left ${
                  isLostActive ? 'bg-red-50' : ''
                }`}
                style={{ borderRight: '3px solid #ef4444' }}
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(239,68,68,0.1)' }}
                  >
                    <XCircle size={16} className="text-red-500" />
                  </div>
                  <div className={`font-medium text-sm ${isLostActive ? 'font-semibold text-red-700' : 'text-slate-700'}`}>
                    Проиграно
                  </div>
                </div>
                <div className="flex items-center">
                  {lostSum > 0 && (
                    <span className="text-xs text-gray-400 mr-1">{formatSum(lostSum)}</span>
                  )}
                  {lostCount > 0 && (
                    <span className="bg-red-100 text-red-700 text-xs font-bold px-1.5 py-0.5 rounded">
                      {lostCount}
                    </span>
                  )}
                </div>
              </button>
            </>
          );
        })()}

        {filteredStages.length === 0 && !isCollapsed && (
          <div className="p-4 text-center text-sm text-gray-400">Ничего не найдено</div>
        )}
      </div>
    </div>
  );
};

export default CrmStages;