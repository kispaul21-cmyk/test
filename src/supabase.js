import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;

console.log('[Supabase] Инициализация:', { url: supabaseUrl, hasKey: !!supabaseKey });

export const supabase = createClient(supabaseUrl, supabaseKey);

// Проверка подключения к crm_messages
supabase.from('crm_messages').select('id').limit(1).then(({ data, error }) => {
  if (error) {
    console.error('[Supabase] Ошибка подключения к crm_messages:', error.code, error.message);
  } else {
    console.log('[Supabase] Подключение к crm_messages OK');
  }
});