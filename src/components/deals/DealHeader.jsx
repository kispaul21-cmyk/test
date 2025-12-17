import React from 'react';
import { Building2, DollarSign, Calendar } from 'lucide-react';

const DealHeader = ({ selectedDeal }) => {
  if (!selectedDeal) return null;

  const formatCurrency = (value) => {
    if (!value) return '—';
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('ru-RU', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  return (
    <div className="h-[72px] bg-white border-b border-gray-200 px-6 flex items-center gap-6 flex-shrink-0">
      {/* Название сделки и компания */}
      <div className="flex-1 min-w-0">
        <h1 className="text-xl font-bold text-slate-800 truncate mb-0.5">
          {selectedDeal.title || 'Без названия'}
        </h1>
        {selectedDeal.company_name && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Building2 size={14} />
            <span className="truncate">{selectedDeal.company_name}</span>
          </div>
        )}
      </div>

      {/* Сумма */}
      {selectedDeal.value && (
        <div className="flex items-center gap-3 px-4 py-2 bg-green-50 rounded-lg border border-green-200">
          <DollarSign size={20} className="text-green-600" />
          <div>
            <div className="text-xs text-green-600 font-medium">Сумма сделки</div>
            <div className="text-lg font-bold text-green-700">
              {formatCurrency(selectedDeal.value)}
            </div>
          </div>
        </div>
      )}

      {/* Дата создания */}
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <Calendar size={16} />
        <span>{formatDate(selectedDeal.created_at)}</span>
      </div>
    </div>
  );
};

export default DealHeader;
