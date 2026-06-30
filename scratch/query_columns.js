const { createClient } = require("@supabase/supabase-js");

// Read .env.local manually
const fs = require('fs');
const path = require('path');
try {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const envFileContent = fs.readFileSync(envPath, 'utf8');
    envFileContent.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const parts = trimmed.split('=');
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
      process.env[key] = val;
    });
  }
} catch (e) {
  console.error("Error parsing .env.local", e);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing env vars");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function main() {
  const { data: tables, error: tablesError } = await supabase
    .from('pg_catalog.pg_tables')
    .select('tablename')
    .eq('schemaname', 'public');
  
  if (tablesError) {
    console.error("Tables error:", tablesError);
  } else {
    console.log("Tables in public schema:", tables.map(t => t.tablename));
  }

  // Get columns of user_profiles
  const { data: cols, error: colsError } = await supabase
    .rpc('get_table_columns_info'); // Wait, pg_catalog query via supabase.rpc or raw sql? 
  
  // Since we don't have SQL endpoint directly through REST unless we query a system view, we can select from information_schema.columns
  // Wait, does RLS allow querying pg_catalog or information_schema?
  // Let's try calling a query using supabase.from or a system function if we can, or we can just try inserting a row.
  // Wait, let's write a simple query using pg_catalog if we have access, or try to select a row to see what is returned.
  const { data: testRow, error: testError } = await supabase
    .from('user_profiles')
    .select('*')
    .limit(1);

  if (testError) {
    console.error("Query user_profiles error:", testError);
  } else {
    console.log("user_profiles test row:", testRow);
  }
}

main();
