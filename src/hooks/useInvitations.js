import { supabase } from '../supabase';

// Генерация случайного токена
const generateToken = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};

// Создать приглашение для сотрудника
export const createInvitation = async (employeeId, email) => {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // +48 часов

  const { data, error } = await supabase
    .from('core_invitations')
    .insert({
      token,
      employee_id: employeeId,
      email,
      expires_at: expiresAt.toISOString()
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating invitation:', error);
    throw error;
  }

  // Обновляем статус сотрудника
  await supabase
    .from('core_employees')
    .update({ invite_status: 'pending' })
    .eq('id', employeeId);

  const inviteUrl = `${window.location.origin}/invite/${token}`;
  return { invitation: data, inviteUrl };
};

// Проверить приглашение по токену
export const verifyInvitation = async (token) => {
  // Запрос без JOIN чтобы работал для анонимных пользователей
  const { data, error } = await supabase
    .from('core_invitations')
    .select('*')
    .eq('token', token)
    .single();

  if (error || !data) {
    console.error('Invitation error:', error);
    return { valid: false, error: 'Приглашение не найдено' };
  }

  // Проверяем, не использовано ли уже
  if (data.used_at) {
    return { valid: false, error: 'Приглашение уже использовано' };
  }

  // Проверяем срок действия
  if (new Date(data.expires_at) < new Date()) {
    return { valid: false, error: 'Срок действия приглашения истёк' };
  }

  // Возвращаем данные приглашения (employee загрузим отдельно после регистрации)
  return {
    valid: true,
    invitation: data,
    employee: { id: data.employee_id, email: data.email }
  };
};

// Принять приглашение (создать пользователя)
export const acceptInvitation = async (token, password) => {
  // 1. Проверяем приглашение
  const verification = await verifyInvitation(token);
  if (!verification.valid) {
    throw new Error(verification.error);
  }

  const { invitation, employee } = verification;

  // 2. Регистрируем пользователя в Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: invitation.email,
    password
  });

  if (authError) {
    console.error('Auth error:', authError);
    throw new Error(authError.message);
  }

  // 3. Связываем пользователя с сотрудником
  const { error: updateError } = await supabase
    .from('core_employees')
    .update({
      user_id: authData.user.id,
      invite_status: 'accepted',
      status: 'active'
    })
    .eq('id', employee.id);

  if (updateError) {
    console.error('Error updating employee:', updateError);
    throw new Error('Не удалось связать аккаунт с сотрудником. Обратитесь к администратору.');
  }

  // 4. Отмечаем приглашение как использованное
  await supabase
    .from('core_invitations')
    .update({ used_at: new Date().toISOString() })
    .eq('token', token);

  return { user: authData.user, employee };
};

// Переотправить приглашение (создать новое)
export const resendInvitation = async (employeeId, email) => {
  // Удаляем старые неиспользованные приглашения
  await supabase
    .from('core_invitations')
    .delete()
    .eq('employee_id', employeeId)
    .is('used_at', null);

  // Создаём новое
  return createInvitation(employeeId, email);
};

// Получить активное приглашение для сотрудника
export const getActiveInvitation = async (employeeId) => {
  const { data } = await supabase
    .from('core_invitations')
    .select('*')
    .eq('employee_id', employeeId)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return data;
};
