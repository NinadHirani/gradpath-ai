// Quick verification: check if the 'payments' table exists in Supabase
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkPaymentsTable() {
  console.log('Checking if payments table exists...\n');

  // 1. Try a simple select on payments
  const { data, error } = await supabase
    .from('payments')
    .select('id')
    .limit(1);

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42P01') {
      console.error('❌ payments table does NOT exist in Supabase.');
      console.log('\nYou need to run the migration:');
      console.log('  supabase/migrations/001_payments.sql');
      console.log('\nOr execute it directly in the Supabase SQL Editor.');
    } else {
      console.error('❌ Error querying payments table:', error.message);
      console.error('   Code:', error.code);
    }
    return false;
  }

  console.log('✅ payments table exists!');
  console.log(`   Rows found: ${data?.length ?? 0}`);

  // 2. Check user_profiles has subscription_tier column
  console.log('\nChecking user_profiles.subscription_tier column...');
  const { data: profileData, error: profileError } = await supabase
    .from('user_profiles')
    .select('subscription_tier')
    .limit(1);

  if (profileError) {
    console.error('❌ Error querying user_profiles.subscription_tier:', profileError.message);
    return false;
  }

  console.log('✅ user_profiles.subscription_tier column exists!');
  return true;
}

checkPaymentsTable()
  .then((ok) => {
    console.log(ok ? '\n🎉 Database is ready for Razorpay integration!' : '\n⚠️  Database needs attention before Razorpay will work.');
    process.exit(ok ? 0 : 1);
  })
  .catch((err) => {
    console.error('Unexpected error:', err);
    process.exit(1);
  });
