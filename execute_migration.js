// Execute the SRD data migration directly
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local
function loadEnvLocal() {
  const envPath = path.join(__dirname, '.env.local');
  const envContent = fs.readFileSync(envPath, 'utf8');
  const envLines = envContent.split('\n');

  envLines.forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      process.env[key] = value;
    }
  });
}

async function executeMigration() {
  console.log('🚀 Starting Draw Steel SRD Data Migration...\n');
  
  // Load environment variables
  loadEnvLocal();
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !supabaseServiceKey) {
    console.log('❌ Missing Supabase configuration');
    return;
  }
  
  // Create admin client
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  
  // Read the migration file
  const migrationPath = path.join(__dirname, 'database', 'srd_data_import.sql');
  
  if (!fs.existsSync(migrationPath)) {
    console.log('❌ Migration file not found:', migrationPath);
    return;
  }
  
  console.log('📄 Reading migration file...');
  const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
  
  console.log('📊 Migration file size:', (migrationSQL.length / 1024 / 1024).toFixed(2), 'MB');
  
  // Count the number of INSERT statements
  const insertCount = (migrationSQL.match(/INSERT INTO/g) || []).length;
  console.log('📝 Total INSERT statements:', insertCount);
  
  console.log('\n⚠️  Ready to execute migration. This will:');
  console.log('   • Insert Draw Steel SRD data into the database');
  console.log('   • Add abilities, classes, character options, and more');
  console.log('   • This operation cannot be easily undone');
  
  console.log('\nTo proceed with the migration:');
  console.log('1. Go to your Supabase Dashboard → SQL Editor');
  console.log('2. Copy the contents of database/srd_data_import.sql');
  console.log('3. Paste and run the SQL');
  console.log('\nAlternatively, use the Supabase CLI:');
  console.log('   supabase db push');
  
  // Test connection first
  console.log('\n🔍 Testing database connection...');
  try {
    const { data, error } = await supabase.from('ancestries').select('count');
    if (error) {
      console.log('❌ Database connection failed:', error.message);
    } else {
      console.log('✅ Database connection successful');
    }
  } catch (err) {
    console.log('❌ Connection error:', err.message);
  }
}

// Execute the migration check
executeMigration().catch(console.error);