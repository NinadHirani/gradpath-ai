import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('URL:', supabaseUrl);
console.log('Anon Key length:', supabaseAnonKey?.length);
console.log('Service Role Key length:', serviceRoleKey?.length);

const supabase = createClient(supabaseUrl, serviceRoleKey || supabaseAnonKey);

async function test() {
  try {
    console.log('Testing connection...');
    const { data, error } = await supabase.from('user_profiles').select('*').limit(5);
    if (error) {
      console.error('Error fetching user_profiles:', error);
    } else {
      console.log('Successfully fetched user_profiles. Count:', data.length);
      console.log('Data:', data);
    }
  } catch (e) {
    console.error('Exception:', e);
  }
}

test();
