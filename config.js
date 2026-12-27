'use strict';
// From Supabase project settings. The publishable (anon) key is safe to expose
// ONLY because setup.sql turns on row level security. Never paste the secret key.
const SUPABASE_URL = '';
const SUPABASE_KEY = '';
const db = SUPABASE_URL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
