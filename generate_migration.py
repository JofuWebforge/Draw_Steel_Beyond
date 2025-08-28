#!/usr/bin/env python3
"""
Draw Steel SRD Data to SQL Migration Generator

This script processes all Draw Steel SRD data from JSON files and generates
SQL INSERT statements for direct database import via Supabase migrations.
"""

import os
import json
import logging
from pathlib import Path
from typing import Dict, Any, List

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class SQLMigrationGenerator:
    def __init__(self):
        """Initialize the migration generator"""
        self.data_root = Path("draw-steel/src/packs")
        self.output_file = Path("database/srd_data_import.sql")
        
        # Statistics tracking
        self.stats = {
            'abilities': 0,
            'classes': 0,
            'character_options': 0,
            'origins': 0,
            'monsters': 0,
            'monster_features': 0,
            'journals': 0,
            'rewards': 0,
            'tables': 0,
            'errors': 0
        }
        
        self.sql_statements = []

    def escape_sql_string(self, value: str) -> str:
        """Escape SQL string values"""
        if value is None:
            return 'NULL'
        return "'" + str(value).replace("'", "''") + "'"

    def normalize_data(self, item: Dict[str, Any], data_type: str) -> Dict[str, Any]:
        """Normalize item data for database insertion"""
        normalized = {
            'id': item.get('_id'),
            'name': item.get('name', ''),
            'type': data_type,
            'raw_data': json.dumps(item),
            'system_data': json.dumps(item.get('system', {})),
            'source_book': item.get('system', {}).get('source', {}).get('book'),
            'source_page': item.get('system', {}).get('source', {}).get('page'),
            'img': item.get('img'),
            'folder': item.get('folder')
        }
        
        # Add type-specific fields based on item type
        item_type = item.get('type', '')
        
        if data_type == 'ability' or item_type == 'ability':
            system = item.get('system', {})
            normalized.update({
                'ability_type': system.get('type'),
                'category': system.get('category'),
                'keywords': json.dumps(system.get('keywords', [])),
                'resource': system.get('resource'),
                'trigger': system.get('trigger'),
                'distance_type': system.get('distance', {}).get('type'),
                'target_type': system.get('target', {}).get('type'),
                'target_value': system.get('target', {}).get('value'),
                'effect_before': system.get('effect', {}).get('before'),
                'effect_after': system.get('effect', {}).get('after')
            })
        
        elif data_type == 'class':
            system = item.get('system', {})
            normalized.update({
                'primary_resource': system.get('primary'),
                'epic_resource': system.get('epic'),
                'turn_gain': system.get('turnGain'),
                'starting_stamina': system.get('stamina', {}).get('starting'),
                'stamina_per_level': system.get('stamina', {}).get('level'),
                'recoveries': system.get('recoveries'),
                'core_characteristics': json.dumps(system.get('characteristics', {}).get('core', []))
            })
        
        elif data_type == 'monster':
            system = item.get('system', {})
            normalized.update({
                'level': system.get('level'),
                'role': system.get('role'),
                'size': system.get('size'),
                'speed': system.get('speed'),
                'stamina': system.get('stamina'),
                'immunities': json.dumps(system.get('immunities', [])),
                'weaknesses': json.dumps(system.get('weaknesses', []))
            })
        
        # Remove None values and convert to strings for SQL
        return {k: v for k, v in normalized.items() if v is not None}

    def generate_insert_statement(self, data: Dict[str, Any]) -> str:
        """Generate SQL INSERT statement for a single item"""
        columns = list(data.keys())
        values = []
        
        for col in columns:
            value = data[col]
            if isinstance(value, (int, float)) and value is not None:
                values.append(str(value))
            else:
                values.append(self.escape_sql_string(value))
        
        columns_str = ', '.join(columns)
        values_str = ', '.join(values)
        
        return f"INSERT INTO game_content ({columns_str}) VALUES ({values_str});"

    def process_directory(self, directory: Path, data_type: str):
        """Process all JSON files in a directory"""
        logger.info(f"Processing {data_type} from {directory}")
        
        for json_file in directory.rglob("*.json"):
            if json_file.name.startswith("folders_"):
                continue  # Skip folder metadata files
                
            try:
                with open(json_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                normalized = self.normalize_data(data, data_type)
                sql_statement = self.generate_insert_statement(normalized)
                self.sql_statements.append(sql_statement)
                
                self.stats[data_type.replace('-', '_')] += 1
                
            except Exception as e:
                logger.error(f"Error processing {json_file}: {e}")
                # Log more details for debugging
                logger.debug(f"JSON data keys: {list(data.keys()) if 'data' in locals() else 'No data loaded'}")
                self.stats['errors'] += 1

    def generate_migration(self):
        """Generate complete SQL migration file"""
        logger.info("Starting Draw Steel SRD data migration generation")
        
        # Add header comment
        header = """-- Draw Steel SRD Data Import Migration
-- Generated automatically from JSON files
-- This migration inserts all game content data

-- Clear existing SRD data (optional - remove this line if you want to keep existing data)
-- DELETE FROM game_content WHERE source_book IS NOT NULL;

"""
        self.sql_statements.insert(0, header)
        
        # Define data type mappings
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
            directory_path = self.data_root / directory_name
            if directory_path.exists():
                self.process_directory(directory_path, data_type)
            else:
                logger.warning(f"Directory not found: {directory_path}")
        
        # Write SQL file
        self.output_file.parent.mkdir(exist_ok=True)
        with open(self.output_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(self.sql_statements))
        
        self.log_statistics()

    def log_statistics(self):
        """Log generation statistics"""
        logger.info("Generation Statistics:")
        logger.info("=" * 50)
        for key, value in self.stats.items():
            if key != 'errors':
                logger.info(f"{key.replace('_', ' ').title()}: {value}")
        logger.info(f"Errors: {self.stats['errors']}")
        logger.info("=" * 50)
        
        total_items = sum(v for k, v in self.stats.items() if k != 'errors')
        logger.info(f"Total items processed: {total_items}")
        logger.info(f"SQL file generated: {self.output_file}")

def main():
    """Main execution function"""
    try:
        generator = SQLMigrationGenerator()
        generator.generate_migration()
        
        logger.info("✅ SQL migration file generated successfully!")
        logger.info("You can now apply this migration using the Supabase CLI or dashboard.")
        
    except Exception as e:
        logger.error(f"Migration generation failed: {e}")
        raise

if __name__ == "__main__":
    main()