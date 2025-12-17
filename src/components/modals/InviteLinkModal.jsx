import { useState } from 'react';
import { X, Copy, Check, Link, Clock, Send } from 'lucide-react';

const InviteLinkModal = ({ isOpen, onClose, inviteUrl, employeeName, employeeEmail }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleShareTelegram = () => {
    const text = `Приглашение в CRM\n\nЗдравствуйте, ${employeeName}!\nВас пригласили в команду.\n\nСсылка для входа:\n${inviteUrl}`;
    window.open(`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleShareWhatsApp = () => {
    const text = `Приглашение в CRM\n\nЗдравствуйте, ${employeeName}!\nВас пригласили в команду.\n\nСсылка для входа: ${inviteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-white">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Link size={20} />
              </div>
              <div>
                <h2 className="font-bold">Приглашение создано</h2>
                <p className="text-sm text-blue-100">Отправьте ссылку сотруднику</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition"
            >
              <X size={20} className="text-white" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Employee info */}
          <div className="mb-4 p-3 bg-slate-50 rounded-xl">
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-800">{employeeName}</span>
              {employeeEmail && <span className="text-slate-400 ml-2">({employeeEmail})</span>}
            </p>
          </div>

          {/* Invite URL */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">
              Ссылка-приглашение
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={inviteUrl}
                readOnly
                className="flex-1 px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-700 font-mono truncate"
              />
              <button
                onClick={handleCopy}
                className={`px-4 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
                  copied
                    ? 'bg-green-500 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {copied ? <Check size={18} /> : <Copy size={18} />}
                {copied ? 'Скопировано' : 'Копировать'}
              </button>
            </div>
          </div>

          {/* Expiry notice */}
          <div className="flex items-center gap-2 mb-6 text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
            <Clock size={16} />
            <span>Ссылка действительна 48 часов</span>
          </div>

          {/* Share buttons */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
              Быстрая отправка
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleShareTelegram}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#0088cc] hover:bg-[#0077b5] text-white rounded-xl transition"
              >
                <Send size={18} />
                Telegram
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl transition"
              >
                <Send size={18} />
                WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-slate-600 hover:text-slate-800 font-medium transition"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};

export default InviteLinkModal;
