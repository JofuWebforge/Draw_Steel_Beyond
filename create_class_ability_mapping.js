const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local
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

async function createClassAbilityMapping() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('🔗 Connecting to database...');
    await client.connect();
    console.log('✅ Connected successfully!\n');

    // First, get all classes and their advancement data to find ability folder mappings
    console.log('🔍 MAPPING CLASSES TO ABILITY FOLDERS:\n');
    
    const classData = await client.query(`
      SELECT name, system_data->'advancements' as advancements, raw_data
      FROM game_content 
      WHERE type = 'class' 
        AND name IN ('Censor', 'Conduit', 'Elementalist', 'Fury', 'Null', 'Shadow', 'Tactician', 'Talent', 'Troubadour')
      ORDER BY name
    `);

    const classAbilityMapping = {};
    
    for (const classRow of classData.rows) {
      console.log(`\n🎯 ${classRow.name.toUpperCase()}:`);
      
      const advancements = typeof classRow.advancements === 'string' 
        ? JSON.parse(classRow.advancements) 
        : classRow.advancements;
      
      const abilityFolders = new Set();
      
      // Extract ability references from advancements
      Object.values(advancements || {}).forEach(advancement => {
        if (advancement.pool) {
          advancement.pool.forEach(poolItem => {
            if (poolItem.uuid && poolItem.uuid.includes('abilities')) {
              // Extract ability ID from UUID
              const abilityId = poolItem.uuid.split('.').pop();
              console.log(`   Found ability reference: ${abilityId}`);
            }
          });
        }
      });
      
      // Now let's find abilities that belong to this class by searching for class-specific patterns
      const classNamePattern = classRow.name.toLowerCase();
      
      // Search for abilities that likely belong to this class
      const potentialAbilities = await client.query(`
        SELECT folder, COUNT(*) as count, array_agg(name ORDER BY name) FILTER (WHERE rn <= 5) as sample_names
        FROM (
          SELECT folder, name,
                 ROW_NUMBER() OVER (PARTITION BY folder ORDER BY name) as rn
          FROM game_content 
          WHERE type = 'ability' 
            AND (
              LOWER(name) LIKE '%' || $1 || '%' OR
              LOWER(system_data::text) LIKE '%' || $1 || '%' OR
              system_data->>'category' = 'heroic' OR
              system_data->>'type' IN ('main', 'signature')
            )
        ) t
        GROUP BY folder
        HAVING COUNT(*) >= 2  -- Only folders with multiple abilities
        ORDER BY count DESC
        LIMIT 5
      `, [classNamePattern]);

      potentialAbilities.rows.forEach(row => {
        console.log(`   Potential folder: ${row.folder} (${row.count} abilities)`);
        console.log(`     Examples: ${row.sample_names.slice(0, 3).join(', ')}`);
        abilityFolders.add(row.folder);
      });

      classAbilityMapping[classRow.name] = Array.from(abilityFolders);
    }

    // Now let's create a more comprehensive mapping by analyzing the folder structure
    console.log('\n🏗️  CREATING COMPREHENSIVE CLASS-ABILITY MAPPING:\n');
    
    // Get all folders with their ability counts
    const folderAnalysis = await client.query(`
      SELECT 
        folder,
        COUNT(*) as ability_count,
        array_agg(DISTINCT system_data->>'category') FILTER (WHERE system_data->>'category' IS NOT NULL) as categories,
        array_agg(DISTINCT system_data->>'type') FILTER (WHERE system_data->>'type' IS NOT NULL) as types,
        array_agg(name ORDER BY name) FILTER (WHERE rn <= 3) as sample_names
      FROM (
        SELECT folder, name, system_data,
               ROW_NUMBER() OVER (PARTITION BY folder ORDER BY name) as rn
        FROM game_content 
        WHERE type = 'ability' AND folder IS NOT NULL
      ) t
      GROUP BY folder
      HAVING COUNT(*) >= 3  -- Only significant folders
      ORDER BY ability_count DESC
    `);

    // Analyze patterns to assign folders to classes
    const finalMapping = {
      'Basic Abilities': ['YKzQ5cCX8knW8fAc'], // Basic abilities like Aid Attack, Charge, etc.
      'Kit Abilities': ['9MmUCFDVEUEgDY04'], // Kit-specific abilities
      'Perks': ['inlCRuoVqrlKipgA'], // General perks
      'Censor': [],
      'Conduit': [],
      'Elementalist': [],
      'Fury': [],
      'Null': [],
      'Shadow': [],
      'Tactician': [],
      'Talent': [],
      'Troubadour': []
    };

    console.log('📊 FOLDER ANALYSIS:');
    folderAnalysis.rows.forEach(row => {
      console.log(`\nFolder: ${row.folder} (${row.ability_count} abilities)`);
      console.log(`  Categories: ${(row.categories || []).join(', ')}`);
      console.log(`  Types: ${(row.types || []).join(', ')}`);
      console.log(`  Examples: ${row.sample_names.join(', ')}`);
      
      // Try to assign based on ability names and patterns
      const sampleText = row.sample_names.join(' ').toLowerCase();
      
      if (sampleText.includes('censor') || sampleText.includes('judgment') || sampleText.includes('arrest')) {
        finalMapping['Censor'].push(row.folder);
        console.log(`  → ASSIGNED TO: Censor`);
      } else if (sampleText.includes('healing') || sampleText.includes('grace') || sampleText.includes('blessed') || sampleText.includes('divine')) {
        finalMapping['Conduit'].push(row.folder);
        console.log(`  → ASSIGNED TO: Conduit`);
      } else if (sampleText.includes('fire') || sampleText.includes('element') || sampleText.includes('incinerat') || sampleText.includes('kinetic')) {
        finalMapping['Elementalist'].push(row.folder);
        console.log(`  → ASSIGNED TO: Elementalist`);
      } else if (sampleText.includes('fury') || sampleText.includes('wild') || sampleText.includes('rage') || sampleText.includes('blood')) {
        finalMapping['Fury'].push(row.folder);
        console.log(`  → ASSIGNED TO: Fury`);
      } else if (sampleText.includes('void') || sampleText.includes('null') || sampleText.includes('inertia') || sampleText.includes('phase')) {
        finalMapping['Null'].push(row.folder);
        console.log(`  → ASSIGNED TO: Null`);
      } else if (sampleText.includes('shadow') || sampleText.includes('stealth') || sampleText.includes('assassin') || sampleText.includes('throat')) {
        finalMapping['Shadow'].push(row.folder);
        console.log(`  → ASSIGNED TO: Shadow`);
      } else if (sampleText.includes('squad') || sampleText.includes('tactical') || sampleText.includes('formation') || sampleText.includes('command')) {
        finalMapping['Tactician'].push(row.folder);
        console.log(`  → ASSIGNED TO: Tactician`);
      } else if (sampleText.includes('mind') || sampleText.includes('psychic') || sampleText.includes('telekinetic') || sampleText.includes('mental')) {
        finalMapping['Talent'].push(row.folder);
        console.log(`  → ASSIGNED TO: Talent`);
      } else if (sampleText.includes('ballad') || sampleText.includes('song') || sampleText.includes('performance') || sampleText.includes('harmonize')) {
        finalMapping['Troubadour'].push(row.folder);
        console.log(`  → ASSIGNED TO: Troubadour`);
      } else if (row.ability_count <= 11 && (row.categories || []).includes('freeStrike')) {
        // Likely basic abilities
        console.log(`  → ASSIGNED TO: Basic Abilities`);
      } else {
        console.log(`  → UNASSIGNED`);
      }
    });

    // Now create the database table for class-ability restrictions
    console.log('\n📋 CREATING CLASS-ABILITY RESTRICTION RULES:\n');
    
    await client.query('BEGIN');
    
    // Create table for class-specific ability access
    await client.query(`
      CREATE TABLE IF NOT EXISTS class_ability_access (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        class_name TEXT NOT NULL,
        folder_id TEXT,
        access_type TEXT NOT NULL DEFAULT 'allowed', -- 'allowed', 'restricted', 'basic'
        restriction_level INTEGER DEFAULT 1, -- Level requirement
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        
        UNIQUE(class_name, folder_id)
      )
    `);

    // Insert the mappings
    for (const [className, folders] of Object.entries(finalMapping)) {
      if (folders.length === 0) continue;
      
      for (const folderId of folders) {
        await client.query(`
          INSERT INTO class_ability_access (class_name, folder_id, access_type, description)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (class_name, folder_id) DO NOTHING
        `, [
          className,
          folderId,
          className === 'Basic Abilities' || className === 'Kit Abilities' || className === 'Perks' ? 'basic' : 'allowed',
          `${className} specific abilities`
        ]);
        
        console.log(`✅ Added: ${className} → ${folderId}`);
      }
    }

    // Add basic abilities access for all classes
    const basicFolders = ['YKzQ5cCX8knW8fAc', '9MmUCFDVEUEgDY04'];
    const allClasses = ['Censor', 'Conduit', 'Elementalist', 'Fury', 'Null', 'Shadow', 'Tactician', 'Talent', 'Troubadour'];
    
    for (const className of allClasses) {
      for (const folderId of basicFolders) {
        await client.query(`
          INSERT INTO class_ability_access (class_name, folder_id, access_type, description)
          VALUES ($1, $2, 'basic', 'Basic abilities available to all classes')
          ON CONFLICT (class_name, folder_id) DO NOTHING
        `, [className, folderId]);
      }
    }

    await client.query('COMMIT');
    console.log('\n✅ Class-ability mapping created successfully!');

    // Verify the mappings
    console.log('\n📊 VERIFICATION - Class Ability Access:\n');
    const verificationResult = await client.query(`
      SELECT 
        class_name,
        access_type,
        COUNT(*) as folder_count,
        array_agg(folder_id) as folder_ids
      FROM class_ability_access
      GROUP BY class_name, access_type
      ORDER BY class_name, access_type
    `);

    verificationResult.rows.forEach(row => {
      console.log(`${row.class_name} (${row.access_type}): ${row.folder_count} folders`);
    });

    // Save mapping for reference
    fs.writeFileSync(
      path.join(__dirname, 'final_class_ability_mapping.json'), 
      JSON.stringify(finalMapping, null, 2)
    );
    console.log('\n💾 Final mapping saved to final_class_ability_mapping.json');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  } finally {
    await client.end();
  }
}

createClassAbilityMapping();