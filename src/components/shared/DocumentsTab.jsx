import React from 'react';
import { FileText, Upload } from 'lucide-react';

const DocumentsTab = ({ dealId }) => {
  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Шапка */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              📄 Документы
            </h2>
            <p className="text-sm text-gray-500 mt-1">Файлы и документы по заявке</p>
          </div>
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm flex items-center gap-2 shadow-sm transition-colors">
            <Upload size={18} />
            Загрузить файл
          </button>
        </div>
      </div>

      {/* Контент - заглушка */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
            <FileText size={48} className="text-indigo-600" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 mb-3">
            Раздел в разработке
          </h3>
          <p className="text-gray-500 mb-6">
            Здесь будет храниться вся документация по заявке: договоры, КП, счета, акты и другие файлы. Все документы будут организованы и легко доступны.
          </p>
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 text-sm text-left">
            <div className="font-semibold text-indigo-900 mb-2">Запланированные функции:</div>
            <ul className="space-y-1 text-indigo-700">
              <li>• Загрузка файлов (PDF, DOC, XLS, изображения)</li>
              <li>• Просмотр документов онлайн</li>
              <li>• Категории документов</li>
              <li>• История версий</li>
              <li>• Быстрая отправка клиенту</li>
              <li>• Генерация документов из шаблонов</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentsTab;
