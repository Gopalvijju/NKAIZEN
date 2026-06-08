require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Supabase URL or Key missing in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectSchema() {
  console.log(`Connecting to: ${supabaseUrl}`);
  
  try {
    // List tables using a RPC if available, or common tables
    // Since we don't have a direct "list tables" in Supabase client without RPC, 
    // we'll try to query some standard tables we expect based on the project.
    const tablesToCheck = ['payroll_registers', 'invoices', 'compliance_filings', 'audit_logs', 'employees'];
    
    console.log('\n--- Checking Tables ---');
    for (const table of tablesToCheck) {
      const { error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      
      if (error) {
        console.log(`Table [${table}]: Error or Not Found (${error.message})`);
      } else {
        console.log(`Table [${table}]: Found (${count} records)`);
        
        // Fetch sample data
        const { data: sample } = await supabase.from(table).select('*').limit(1);
        if (sample && sample.length > 0) {
          console.log(`  Sample Schema: ${Object.keys(sample[0]).join(', ')}`);
        }
      }
    }

    // Try to get all tables via postgres schema if service key has access
    console.log('\n--- Attempting to list all tables via SQL ---');
    const { data: allTables, error: sqlError } = await supabase.rpc('get_tables'); 
    // Note: 'get_tables' might not exist, but let's see.
    
    if (sqlError) {
      console.log('SQL listing failed (RPC "get_tables" not found or no permission)');
    } else {
      console.log('Tables found via RPC:', allTables);
    }

  } catch (err) {
    console.error('Unexpected error:', err);
  }
}

inspectSchema();
