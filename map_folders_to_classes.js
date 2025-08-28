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

async function mapFoldersToClasses() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('🔗 Connecting to database...');
    await client.connect();
    console.log('✅ Connected successfully!\n');

    // First, let's see if we can find folder information in the original source files
    console.log('🔍 SEARCHING FOR CLASS-FOLDER MAPPINGS:\n');
    
    // Look for folder records in game_content that might contain class names
    const folderRecords = await client.query(`
      SELECT DISTINCT raw_data 
      FROM game_content 
      WHERE type = 'folder' OR name LIKE '%folder%' OR name LIKE '%Censor%' OR name LIKE '%Conduit%' OR name LIKE '%Elementalist%'
      LIMIT 10
    `);

    if (folderRecords.rows.length > 0) {
      console.log('Found folder records:');
      folderRecords.rows.forEach(row => {
        const data = typeof row.raw_data === 'string' ? JSON.parse(row.raw_data) : row.raw_data;
        console.log('Folder data:', JSON.stringify(data, null, 2));
      });
    } else {
      console.log('No folder records found, trying different approach...\n');
    }

    // Let's examine abilities that have obvious class names
    console.log('🎯 FINDING ABILITIES WITH CLASS INDICATORS:\n');
    
    const classIndicatorAbilities = await client.query(`
      SELECT name, folder, system_data->'source'->>'book' as source_book
      FROM game_content 
      WHERE type = 'ability' 
        AND (
          name ILIKE '%censor%' OR 
          name ILIKE '%conduit%' OR 
          name ILIKE '%fury%' OR 
          name ILIKE '%shadow%' OR 
          name ILIKE '%tactician%' OR
          name ILIKE '%talent%' OR
          name ILIKE '%troubadour%' OR
          name ILIKE '%elementalist%' OR
          name ILIKE '%null%'
        )
      ORDER BY name
    `);

    classIndicatorAbilities.rows.forEach(row => {
      console.log(`${row.name} → Folder: ${row.folder}, Source: ${row.source_book}`);
    });

    // Now let's check if we can find patterns by looking at the original Draw Steel folder structure
    console.log('\n📁 ANALYZING ORIGINAL DRAW STEEL SOURCE STRUCTURE:\n');
    
    // Check if we can find the original packs structure from the source
    const packStructure = path.join(__dirname, 'draw-steel', 'src', 'packs', 'abilities');
    
    if (fs.existsSync(packStructure)) {
      console.log('📂 Found original Draw Steel packs structure!');
      const classFolders = fs.readdirSync(packStructure);
      
      console.log('Available class folders in source:');
      classFolders.forEach(folder => {
        if (fs.statSync(path.join(packStructure, folder)).isDirectory()) {
          console.log(`   📁 ${folder}`);
          
          // Try to match with our database folder IDs
          const folderContents = fs.readdirSync(path.join(packStructure, folder));
          console.log(`      Contains ${folderContents.length} files`);
          
          // Look for a folder.json that might contain the ID mapping
          const folderJsonPath = path.join(packStructure, folder, `folders_${folder.replace(/\s+/g, '_')}.json`);
          if (fs.existsSync(folderJsonPath)) {
            const folderData = JSON.parse(fs.readFileSync(folderJsonPath, 'utf8'));
            console.log(`      🔑 Folder ID: ${folderData._id || 'Not found'}`);
          }
        }
      });

      // Now let's try to create the mapping by examining specific folders
      console.log('\n🔍 CREATING FOLDER-TO-CLASS MAPPING:\n');
      
      const classMapping = {};
      
      // Check each class folder for its ID
      const knownClasses = ['Censor_JY7vFbefcnBYK2ly', 'Conduit_5y6vuu4yT5kdzSLd', 'Elementalist_s3OrDyyTAU3eflfS', 
                           'Fury_NsE50OrdFsIk4ND2', 'Null_3CEvbkuuVzQlvD3a', 'Shadow_ymzPghcR2SYV1TKr',
                           'Tactician_If39E6GsmUaOGSIx', 'Talent_W4G9rOoBWQqffx2T', 'Troubadour_MbinHVcKZQ9kJlOA'];
      
      for (const classFolder of knownClasses) {
        const className = classFolder.split('_')[0];
        const classPath = path.join(packStructure, classFolder);
        
        if (fs.existsSync(classPath)) {
          console.log(`\n📋 ${className.toUpperCase()}:`);
          
          // Look for subfolders within each class
          const subfolders = fs.readdirSync(classPath);
          for (const subfolder of subfolders) {
            const subfolderPath = path.join(classPath, subfolder);
            if (fs.statSync(subfolderPath).isDirectory()) {
              console.log(`   📁 ${subfolder}`);
              
              // Try to find the folder ID
              const folderFiles = fs.readdirSync(subfolderPath);
              const folderJsonFile = folderFiles.find(file => file.startsWith('folders_'));
              
              if (folderJsonFile) {
                const folderJsonPath = path.join(subfolderPath, folderJsonFile);
                try {
                  const folderData = JSON.parse(fs.readFileSync(folderJsonPath, 'utf8'));
                  const folderId = folderData._id;
                  console.log(`      🔑 ID: ${folderId}`);
                  
                  // Now check if this folder ID exists in our database
                  const abilityCount = await client.query(
                    'SELECT COUNT(*) as count FROM game_content WHERE folder = $1 AND type = $2',
                    [folderId, 'ability']
                  );
                  
                  console.log(`      📊 Abilities in DB: ${abilityCount.rows[0].count}`);
                  
                  if (!classMapping[className]) classMapping[className] = [];
                  classMapping[className].push({
                    folderId: folderId,
                    folderName: subfolder,
                    abilityCount: parseInt(abilityCount.rows[0].count)
                  });
                  
                } catch (error) {
                  console.log(`      ❌ Error reading folder JSON: ${error.message}`);
                }
              }
            }
          }
        }
      }
      
      // Display the final mapping
      console.log('\n🗺️  FINAL CLASS-TO-FOLDER MAPPING:\n');
      Object.entries(classMapping).forEach(([className, folders]) => {
        console.log(`${className}:`);
        folders.forEach(folder => {
          console.log(`   ${folder.folderId} (${folder.folderName}) - ${folder.abilityCount} abilities`);
        });
        console.log('');
      });
      
      // Save this mapping to a file for later use
      fs.writeFileSync(
        path.join(__dirname, 'class_folder_mapping.json'), 
        JSON.stringify(classMapping, null, 2)
      );
      console.log('💾 Mapping saved to class_folder_mapping.json');

    } else {
      console.log('❌ Original Draw Steel source not found at expected location');
      console.log('Looking for alternative approach...\n');
      
      // Alternative: try to deduce from ability names and patterns
      const patterns = {
        'censor': ['censored', 'judgment', 'purifying', 'arrest', 'blasphemer'],
        'conduit': ['healing', 'grace', 'divine', 'blessed', 'holy'],
        'elementalist': ['element', 'fire', 'ice', 'earth', 'air', 'kinetic'],
        'fury': ['rage', 'blood', 'wild', 'fury', 'primal'],
        'null': ['void', 'null', 'inertia', 'phase', 'nothing'],
        'shadow': ['shadow', 'stealth', 'assassination', 'darkness'],
        'tactician': ['tactical', 'squad', 'formation', 'command'],
        'talent': ['mind', 'psychic', 'telekinetic', 'mental'],
        'troubadour': ['song', 'ballad', 'performance', 'inspire']
      };
      
      for (const [className, keywords] of Object.entries(patterns)) {
        const pattern = keywords.map(k => `name ILIKE '%${k}%'`).join(' OR ');
        const result = await client.query(`
          SELECT folder, COUNT(*) as count, array_agg(name ORDER BY name) FILTER (WHERE rn <= 3) as sample_names
          FROM (
            SELECT folder, name, ROW_NUMBER() OVER (PARTITION BY folder ORDER BY name) as rn
            FROM game_content 
            WHERE type = 'ability' AND (${pattern})
          ) t
          GROUP BY folder
          ORDER BY count DESC
          LIMIT 3
        `);
        
        console.log(`${className.toUpperCase()} pattern matches:`);
        result.rows.forEach(row => {
          console.log(`   Folder ${row.folder}: ${row.count} abilities (${row.sample_names.join(', ')})`);
        });
        console.log('');
      }
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

mapFoldersToClasses();