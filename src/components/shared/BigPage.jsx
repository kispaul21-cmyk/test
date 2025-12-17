import React from 'react';
import { X } from 'lucide-react';

const BigPage = ({ isOpen, onClose, title, icon: Icon, iconColor, children }) => {
  return (
    <div
      className={`absolute inset-0 bg-white z-20 transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Header - h-12 как у левой панели */}
      <div className="h-12 flex items-center justify-between px-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-2">
          {Icon && (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: iconColor || '#3B82F6' }}
            >
              <Icon size={16} className="text-white" />
            </div>
          )}
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={20} className="text-gray-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden h-[calc(100%-48px)]">
        {children}
      </div>
    </div>
  );
};

export default BigPage;
