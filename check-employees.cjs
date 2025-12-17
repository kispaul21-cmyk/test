const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://bvhfqxafkpqsyehxprat.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ2aGZxeGFma3Bxc3llaHhwcmF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzM4NTIyMTgsImV4cCI6MjA0OTQyODIxOH0.rg5Vb2I-Mi6fmGbxEGBmjfhHaFm7vhNSMakvqIZmVBw'
);

async function check() {
  const { data, error } = await supabase
    .from('employees')
    .select('id, first_name, last_name, email, role, status, user_id, is_deleted')
    .order('id');
  
  console.log('Employees:', JSON.stringify(data, null, 2));
  if (error) console.log('Error:', error);
}

check();
