#!/usr/bin/env python3
"""
Draw Steel SRD Data Import Script

This script imports all Draw Steel SRD data from JSON files into a Supabase database.
It handles all data types: abilities, character-options, classes, origins, monsters, etc.
"""

import os
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class DrawSteelDataImporter:
    def __init__(self):
        """Initialize the Supabase client and data structures"""
        self.supabase_url = os.getenv('NEXT_PUBLIC_SUPABASE_URL')
        self.supabase_key = os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
        
        if not self.supabase_url or not self.supabase_key:
            raise ValueError("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables")
        
        self.supabase: Client = create_client(self.supabase_url, self.supabase_key)
        self.data_root = Path("draw-steel/src/packs")
        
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
        
        # Add type-specific fields
        if data_type == 'ability':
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
        
        # Remove None values
        return {k: v for k, v in normalized.items() if v is not None}

    def process_directory(self, directory: Path, data_type: str):
        """Process all JSON files in a directory"""
        logger.info(f"Processing {data_type} from {directory}")
        
        items_to_insert = []
        
        for json_file in directory.rglob("*.json"):
            if json_file.name.startswith("folders_"):
                continue  # Skip folder metadata files
                
            try:
                with open(json_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                normalized = self.normalize_data(data, data_type)
                items_to_insert.append(normalized)
                
            except Exception as e:
                logger.error(f"Error processing {json_file}: {e}")
                self.stats['errors'] += 1
        
        # Batch insert to database
        if items_to_insert:
            try:
                result = self.supabase.table('game_content').insert(items_to_insert).execute()
                self.stats[data_type.replace('-', '_')] += len(items_to_insert)
                logger.info(f"Inserted {len(items_to_insert)} {data_type} items")
            except Exception as e:
                logger.error(f"Database insert error for {data_type}: {e}")
                self.stats['errors'] += 1

    def import_all_data(self):
        """Import all Draw Steel SRD data"""
        logger.info("Starting Draw Steel SRD data import")
        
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
        
        self.log_statistics()

    def log_statistics(self):
        """Log import statistics"""
        logger.info("Import Statistics:")
        logger.info("=" * 50)
        for key, value in self.stats.items():
            if key != 'errors':
                logger.info(f"{key.replace('_', ' ').title()}: {value}")
        logger.info(f"Errors: {self.stats['errors']}")
        logger.info("=" * 50)
        
        total_items = sum(v for k, v in self.stats.items() if k != 'errors')
        logger.info(f"Total items imported: {total_items}")

    def validate_import(self):
        """Validate the import was successful"""
        try:
            # Check total count in database
            result = self.supabase.table('game_content').select('count', count='exact').execute()
            db_count = result.count
            
            # Check counts by type
            type_counts = {}
            for data_type in ['ability', 'class', 'character_option', 'origin', 'monster']:
                result = self.supabase.table('game_content').select('count', count='exact').eq('type', data_type).execute()
                type_counts[data_type] = result.count
            
            logger.info("Database Validation:")
            logger.info(f"Total items in database: {db_count}")
            for data_type, count in type_counts.items():
                logger.info(f"{data_type}: {count}")
            
            return db_count > 0
        
        except Exception as e:
            logger.error(f"Validation error: {e}")
            return False

def main():
    """Main execution function"""
    try:
        importer = DrawSteelDataImporter()
        importer.import_all_data()
        
        # Validate the import
        if importer.validate_import():
            logger.info("✅ Data import completed successfully!")
        else:
            logger.error("❌ Data import validation failed!")
        
    except Exception as e:
        logger.error(f"Import failed: {e}")
        raise

if __name__ == "__main__":
    main()