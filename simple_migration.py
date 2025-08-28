#!/usr/bin/env python3
"""
Simple Draw Steel SRD Data Migration Generator
"""

import os
import json
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def process_single_file():
    """Test processing a single file"""
    test_file = Path("draw-steel/src/packs/abilities/Basic_Abilities_YKzQ5cCX8knW8fAc/ability_Aid_Attack_Xb3S5N1fZyICD58D.json")
    
    with open(test_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    logger.info(f"Loaded data keys: {list(data.keys())}")
    logger.info(f"Type: {data.get('type')}")
    logger.info(f"Name: {data.get('name')}")
    
    # Basic normalization
    normalized = {
        'id': data.get('_id'),
        'name': data.get('name', ''),
        'type': 'ability',
        'raw_data': json.dumps(data),
        'img': data.get('img'),
        'folder': data.get('folder')
    }
    
    logger.info(f"Normalized: {normalized}")
    
    # Generate SQL
    columns = ['id', 'name', 'type', 'raw_data', 'img', 'folder']
    values = []
    
    for col in columns:
        value = normalized[col]
        if value is None:
            values.append('NULL')
        else:
            # Escape single quotes
            escaped = str(value).replace("'", "''")
            values.append(f"'{escaped}'")
    
    sql = f"INSERT INTO game_content ({', '.join(columns)}) VALUES ({', '.join(values)});"
    logger.info(f"SQL: {sql[:200]}...")
    
    return sql

if __name__ == "__main__":
    try:
        sql = process_single_file()
        logger.info("✅ Single file processed successfully!")
        
        # Write to test file
        with open("test_migration.sql", 'w', encoding='utf-8') as f:
            f.write(sql)
        logger.info("SQL written to test_migration.sql")
        
    except Exception as e:
        logger.error(f"Error: {e}")
        raise