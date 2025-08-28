#!/usr/bin/env python3
"""
Working Draw Steel SRD Data Migration Generator
"""

import os
import json
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def escape_sql_string(value):
    """Escape SQL string values"""
    if value is None:
        return 'NULL'
    return "'" + str(value).replace("'", "''") + "'"

def process_directory(directory_path, data_type):
    """Process all JSON files in a directory"""
    logger.info(f"Processing {data_type} from {directory_path}")
    
    sql_statements = []
    count = 0
    errors = 0
    
    for json_file in directory_path.rglob("*.json"):
        if json_file.name.startswith("folders_"):
            continue  # Skip folder metadata files
            
        try:
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            # Basic normalization - keep it simple
            normalized = {
                'id': data.get('_id'),
                'name': data.get('name', ''),
                'type': data_type,
                'raw_data': json.dumps(data),
                'system_data': json.dumps(data.get('system', {})),
                'source_book': data.get('system', {}).get('source', {}).get('book'),
                'source_page': data.get('system', {}).get('source', {}).get('page'),
                'img': data.get('img'),
                'folder': data.get('folder')
            }
            
            # Generate SQL INSERT
            columns = list(normalized.keys())
            values = [escape_sql_string(normalized[col]) for col in columns]
            
            sql = f"INSERT INTO game_content ({', '.join(columns)}) VALUES ({', '.join(values)});"
            sql_statements.append(sql)
            count += 1
            
        except Exception as e:
            logger.error(f"Error processing {json_file}: {e}")
            errors += 1
    
    logger.info(f"Processed {count} {data_type} items with {errors} errors")
    return sql_statements, count, errors

def generate_complete_migration():
    """Generate complete migration for all data"""
    logger.info("Starting complete SRD data migration generation")
    
    data_root = Path("draw-steel/src/packs")
    all_sql = []
    total_count = 0
    total_errors = 0
    
    # Add header
    header = """-- Draw Steel SRD Data Import Migration
-- Generated automatically from JSON files
-- This migration inserts all game content data

-- Clear existing SRD data (optional - remove this line if you want to keep existing data)
-- DELETE FROM game_content WHERE source_book IS NOT NULL;

"""
    all_sql.append(header)
    
    # Process each data type
    data_mappings = {
        'abilities': 'ability',
        'classes': 'class',
        'character-options': 'character_option',
        'origins': 'origin',
        'monsters': 'monster',
        'monster-features': 'monster_feature',
        'journals': 'journal',
        'rewards': 'reward',
        'tables': 'table'
    }
    
    for directory_name, data_type in data_mappings.items():
        directory_path = data_root / directory_name
        if directory_path.exists():
            sql_statements, count, errors = process_directory(directory_path, data_type)
            all_sql.extend(sql_statements)
            total_count += count
            total_errors += errors
        else:
            logger.warning(f"Directory not found: {directory_path}")
    
    # Write to file
    output_file = Path("database/srd_data_import.sql")
    output_file.parent.mkdir(exist_ok=True)
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('\n'.join(all_sql))
    
    logger.info("=" * 50)
    logger.info(f"Total items processed: {total_count}")
    logger.info(f"Total errors: {total_errors}")
    logger.info(f"SQL file generated: {output_file}")
    logger.info("=" * 50)
    
    return output_file

if __name__ == "__main__":
    try:
        output_file = generate_complete_migration()
        logger.info("✅ SQL migration file generated successfully!")
        logger.info("You can now apply this migration using Supabase.")
        
    except Exception as e:
        logger.error(f"Migration generation failed: {e}")
        raise