require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('FATAL: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in environment. Never hardcode credentials.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function inspectDatabase() {
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('🔍 SUPABASE DATABASE SCHEMA INSPECTOR');
  console.log('═══════════════════════════════════════════════════════════════\n');

  try {
    console.log('📡 Testing Supabase connection...');
    console.log('URL: ' + supabaseUrl);
    console.log('Using Service Role Key: ' + supabaseServiceKey.substring(0, 15) + '...\n');

    // Tables to check - based on existing code
    const tablesToCheck = [
      'payroll_registers',
      'invoices', 
      'compliance_filings',
      'audit_logs',
      'employees',
      'departments',
      'users',
      'roles',
      'permissions',
      'projects',
      'tasks',
      'clients',
      'products',
      'transactions',
      'logs',
      'settings',
      'face_signatures',
      'attendance',
      'documents',
      'notifications'
    ];

    console.log('📊 Scanning ' + tablesToCheck.length + ' potential tables...\n');
    console.log('━'.repeat(80));

    let foundTables = [];
    let totalRecords = 0;

    // First pass: Discover which tables exist
    console.log('\n🔎 Discovering available tables...\n');
    for (const table of tablesToCheck) {
      try {
        const { error } = await supabase
          .from(table)
          .select('*', { count: 'exact', head: true })
          .limit(1);

        if (!error) {
          foundTables.push(table);
          console.log('  ✅ ' + table + ': exists');
        }
      } catch (_e) {
        // Table doesn't exist
      }
    }

    if (foundTables.length === 0) {
      console.log('\n❌ No tables found in Supabase database');
      console.log('\n💡 Possible issues:');
      console.log('  1. Service role key is invalid or doesn\'t have permissions');
      console.log('  2. No tables exist in the database yet');
      console.log('  3. All tables have RLS policies blocking access\n');
      return;
    }

    console.log('\n✅ Found ' + foundTables.length + ' table(s)\n');
    console.log('━'.repeat(80));

    // Second pass: Get schema and sample data for each table
    for (const table of foundTables) {
      console.log('\n📌 Table: ' + table.toUpperCase());
      console.log('─'.repeat(80));

      try {
        const { data, error, count } = await supabase
          .from(table)
          .select('*', { count: 'exact' })
          .limit(5);

        if (error) {
          console.log('  ⚠️  Error: ' + error.message);
          continue;
        }

        console.log('  ✅ Total rows: ' + count);
        totalRecords += count;

        if (data && data.length > 0) {
          const columns = Object.keys(data[0]);
          const columnTypes = {};

          // Infer column types from first row
          for (const col of columns) {
            const value = data[0][col];
            if (value === null) {
              columnTypes[col] = 'NULL';
            } else if (typeof value === 'boolean') {
              columnTypes[col] = 'boolean';
            } else if (typeof value === 'number') {
              columnTypes[col] = Number.isInteger(value) ? 'integer' : 'number';
            } else if (typeof value === 'string') {
              // Try to detect if it looks like a date/UUID
              if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
                columnTypes[col] = 'timestamp/date';
              } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) {
                columnTypes[col] = 'uuid';
              } else {
                columnTypes[col] = 'string';
              }
            } else if (Array.isArray(value)) {
              columnTypes[col] = 'array';
            } else if (typeof value === 'object') {
              columnTypes[col] = 'object/json';
            } else {
              columnTypes[col] = typeof value;
            }
          }

          console.log('  📝 Columns (' + columns.length + '):');
          columns.forEach(col => {
            console.log('      • ' + col + ': ' + columnTypes[col]);
          });

          console.log('\n  📊 Sample Data (' + Math.min(5, data.length) + ' rows):');

          data.forEach((row, idx) => {
            console.log('\n    Row ' + (idx + 1) + ':');
            Object.entries(row).forEach(([key, value]) => {
              let displayValue;
              if (value === null) {
                displayValue = 'null';
              } else if (typeof value === 'string' && value.length > 70) {
                displayValue = value.substring(0, 70) + '...';
              } else if (typeof value === 'object') {
                displayValue = JSON.stringify(value).substring(0, 70);
              } else {
                displayValue = String(value);
              }
              console.log('      ' + key + ': ' + displayValue);
            });
          });
        } else {
          console.log('  📝 Table is empty (0 rows)');
        }
      } catch (err) {
        console.log('  ⚠️  Error accessing table: ' + err.message);
      }
    }

    console.log('\n' + '═'.repeat(80));
    console.log('\n📊 INSPECTION SUMMARY:');
    console.log('  ✅ Tables found: ' + foundTables.length);
    console.log('  📈 Total records: ' + totalRecords);
    console.log('\n  Tables discovered:');
    foundTables.forEach(t => console.log('    • ' + t));
    console.log('\n✅ Schema inspection complete!\n');

  } catch (error) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  }
}

inspectDatabase().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
