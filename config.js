'use strict';
// From Supabase project settings. The publishable (anon) key is safe to expose
// ONLY because setup.sql turns on row level security. Never paste the secret key.
const SUPABASE_URL = 'https://uhirvelyanugpivzvczr.supabase.co';
const SUPABASE_KEY = 'sb_publishable_bQTF1rcc2u2NrM_FN_Ha-Q_eyvIIF-4';
const db = SUPABASE_URL && window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
