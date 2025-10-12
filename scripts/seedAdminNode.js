#!/usr/bin/env node
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@drc.com';
  const password = process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || 'drc1011@';
  const fullName = process.env.ADMIN_NAME || 'Admin';

  // Create the auth user using the service role key. This will place the user in auth.users
  // and will not create any application profile rows. That keeps admin-only in Auth as requested.
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName }
  });

  if (error) {
    // If the user already exists, the admin.createUser call may fail. Try to find the user instead.
    console.error('Error creating admin auth user:', error.message || error);
    // Attempt to fetch the existing user by email
    const { data: users, error: listErr } = await supabase.auth.admin.listUsers();
    if (listErr) {
      console.error('Also failed to list users:', listErr.message || listErr);
      process.exit(2);
    }
    const existing = (users?.users || []).find(u => u.email === email);
    if (existing) {
      console.log('Admin auth user already exists:', existing.id, existing.email);
      return;
    }
    process.exit(2);
  }

  console.log('Admin auth user created:', data.user?.id, data.user?.email);
}

seedAdmin().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(3);
});
