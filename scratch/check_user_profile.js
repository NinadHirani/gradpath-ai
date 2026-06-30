const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = "https://gmknziewebpuxsxqzqcl.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdta256aWV3ZWJwdXhzeHF6cWNsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTQ3MTY0MSwiZXhwIjoyMDg3MDQ3NjQxfQ.pmeQtkA5K3cwvRWhOUpholubFzR5eu96y_DMYnczMRU";

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function checkAllProfiles() {
  try {
    const { data: userProfiles, error } = await supabaseAdmin
      .from("user_profiles")
      .select("user_id, email, onboarding_complete, preferences")
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Profile query error:", error);
    } else {
      console.log("Database user_profiles rows:", userProfiles.map(p => ({
        user_id: p.user_id,
        email: p.email,
        onboarding_complete: p.onboarding_complete,
        pref_onboarding: p.preferences?.onboarding_complete
      })));
    }
  } catch (err) {
    console.error("Unexpected error:", err);
  }
}

checkAllProfiles();
