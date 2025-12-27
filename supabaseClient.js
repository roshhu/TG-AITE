const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: process.env.NODE_ENV === 'production' ? '.env.production' : '.env' });

const supabaseUrl = process.env.SUPABASE_URL || 'https://boltokgbszluoliaefpv.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY; 

if (!supabaseUrl || !supabaseKey) {
    console.warn("Supabase credentials missing!");
}

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = { supabase };
