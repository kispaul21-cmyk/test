import { useState, useEffect } from 'react';
import { Lock, Loader2, CheckCircle, XCircle, UserPlus } from 'lucide-react';
import { verifyInvitation, acceptInvitation } from '../hooks/useInvitations';

const InvitePage = ({ token, onSuccess }) => {
  const [status, setStatus] = useState('loading'); // loading, valid, invalid, success
  const [error, setError] = useState('');
  const [employee, setEmployee] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkInvitation();
  }, [token]);

  const checkInvitation = async () => {
    setStatus('loading');
    const result = await verifyInvitation(token);

    if (result.valid) {
      setStatus('valid');
      setEmployee(result.employee);
    } else {
      setStatus('invalid');
      setError(result.error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Пароль должен быть не менее 6 символов');
      return;
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    setIsSubmitting(true);

    try {
      await acceptInvitation(token, password);
      setStatus('success');

      // Редирект через 2 секунды
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    } catch (err) {
      setError(err.message || 'Ошибка при создании аккаунта');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Загрузка
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={48} className="text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Проверка приглашения...</p>
        </div>
      </div>
    );
  }

  // Приглашение недействительно
  if (status === 'invalid') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle size={40} className="text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Приглашение недействительно</h1>
          <p className="text-slate-400 mb-6">{error}</p>
          <a
            href="/"
            className="inline-block px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
          >
            На главную
          </a>
        </div>
      </div>
    );
  }

  // Успешная регистрация
  if (status === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Добро пожаловать!</h1>
          <p className="text-slate-400 mb-4">Аккаунт успешно создан</p>
          <p className="text-sm text-slate-500">Перенаправление в CRM...</p>
        </div>
      </div>
    );
  }

  // Форма создания пароля
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Логотип */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-white text-2xl font-bold">CRM</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Присоединяйтесь к команде!</h1>
          {employee?.email && (
            <p className="text-slate-400 mt-2">
              Создайте аккаунт для <span className="text-white font-medium">{employee.email}</span>
            </p>
          )}
        </div>

        {/* Форма */}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center gap-3 mb-6 p-3 bg-blue-50 rounded-xl">
            <UserPlus size={20} className="text-blue-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">Создайте пароль</p>
              <p className="text-xs text-slate-500">для входа в систему</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Пароль</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                required
                minLength={6}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Подтвердите пароль</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Повторите пароль"
                required
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <>
                <CheckCircle size={20} />
                Создать аккаунт
              </>
            )}
          </button>
        </form>

        <p className="text-center text-slate-500 text-sm mt-6">
          Уже есть аккаунт?{' '}
          <a href="/" className="text-blue-400 hover:text-blue-300">
            Войти
          </a>
        </p>
      </div>
    </div>
  );
};

export default InvitePage;
