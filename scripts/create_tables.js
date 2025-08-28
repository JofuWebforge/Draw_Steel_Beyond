// Create database tables using Supabase client
const { createClient } = require('@supabase/supabase-js');

// Manually load environment variables from .env.local
const fs = require('fs');
const path = require('path');

try {
  const envPath = path.join(__dirname, '..', '.env.local');
  const envFile = fs.readFileSync(envPath, 'utf8');
  
  envFile.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length) {
      const value = valueParts.join('=').trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
} catch (err) {
  console.log('Could not load .env.local file:', err.message);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('Creating database tables...');

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const schema = `
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Core game content tables
CREATE TABLE IF NOT EXISTS ancestries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    source_book TEXT,
    source_page INTEGER,
    source_license TEXT,
    source_revision INTEGER,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ancestry_traits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ancestry_id UUID REFERENCES ancestries(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    cost INTEGER DEFAULT 0,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    source_book TEXT,
    source_page INTEGER,
    source_license TEXT,
    source_revision INTEGER,
    heroic_resource_name TEXT,
    base_stamina INTEGER,
    stamina_per_level INTEGER,
    base_recoveries INTEGER,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subclasses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    source_book TEXT,
    source_page INTEGER,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS abilities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    source_book TEXT,
    source_page INTEGER,
    source_license TEXT,
    source_revision INTEGER,
    ability_type TEXT,
    resource_cost INTEGER,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    source_book TEXT,
    source_page INTEGER,
    source_license TEXT,
    source_revision INTEGER,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_advancements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    level_requirement INTEGER NOT NULL,
    advancement_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    item_uuid TEXT,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Character data tables  
CREATE TABLE IF NOT EXISTS characters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID,
    name TEXT NOT NULL,
    level INTEGER DEFAULT 1,
    experience_points INTEGER DEFAULT 0,
    ancestry_id UUID REFERENCES ancestries(id),
    class_id UUID REFERENCES classes(id),
    subclass_id UUID REFERENCES subclasses(id),
    kit_id UUID REFERENCES kits(id),
    current_stamina INTEGER,
    current_recoveries INTEGER,
    current_heroic_resource INTEGER,
    backstory TEXT,
    system_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Junction tables for character selections
CREATE TABLE IF NOT EXISTS character_ancestry_traits (
    character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
    ancestry_trait_id UUID REFERENCES ancestry_traits(id) ON DELETE CASCADE,
    PRIMARY KEY (character_id, ancestry_trait_id)
);

CREATE TABLE IF NOT EXISTS character_abilities (
    character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
    ability_id UUID REFERENCES abilities(id) ON DELETE CASCADE,
    PRIMARY KEY (character_id, ability_id)
);

-- Campaign management tables
CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    director_id UUID,
    name TEXT NOT NULL,
    description TEXT,
    settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_characters (
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (campaign_id, character_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_ancestries_slug ON ancestries(slug);
CREATE INDEX IF NOT EXISTS idx_classes_slug ON classes(slug);
CREATE INDEX IF NOT EXISTS idx_abilities_slug ON abilities(slug);
CREATE INDEX IF NOT EXISTS idx_kits_slug ON kits(slug);
CREATE INDEX IF NOT EXISTS idx_characters_user_id ON characters(user_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_director_id ON campaigns(director_id);

-- JSONB indexes for system_data queries
CREATE INDEX IF NOT EXISTS idx_ancestries_system_data ON ancestries USING gin(system_data);
CREATE INDEX IF NOT EXISTS idx_classes_system_data ON classes USING gin(system_data);
CREATE INDEX IF NOT EXISTS idx_abilities_system_data ON abilities USING gin(system_data);
CREATE INDEX IF NOT EXISTS idx_kits_system_data ON kits USING gin(system_data);
CREATE INDEX IF NOT EXISTS idx_characters_system_data ON characters USING gin(system_data);
`;

async function createTables() {
  try {
    console.log('Executing schema...');
    const { data, error } = await supabase.rpc('exec', { sql: schema });
    
    if (error) {
      console.error('❌ Schema creation failed:', error.message);
      return false;
    }
    
    console.log('✅ Database schema created successfully');
    return true;
    
  } catch (err) {
    console.error('❌ Unexpected error:', err.message);
    return false;
  }
}

createTables().then((success) => {
  process.exit(success ? 0 : 1);
});