#!/usr/bin/env python3
"""
Draw Steel Beyond - Data Migration Script
Imports Draw Steel SRD JSON data into PostgreSQL database
"""

import json
import os
import sys
import psycopg2
from psycopg2.extras import Json
from pathlib import Path
import uuid
import logging
import re

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DrawSteelMigrator:
    def __init__(self, db_url, draw_steel_path):
        self.db_url = db_url
        self.draw_steel_path = Path(draw_steel_path)
        self.conn = None
        
    def connect_db(self):
        """Connect to PostgreSQL database"""
        try:
            self.conn = psycopg2.connect(self.db_url)
            self.conn.autocommit = False
            logger.info("Database connection established")
        except Exception as e:
            logger.error(f"Database connection failed: {e}")
            sys.exit(1)
    
    def clean_html(self, text):
        """Remove HTML tags from text"""
        if not text:
            return ""
        # Remove HTML tags
        clean = re.sub(r'<[^>]+>', '', str(text))
        # Replace HTML entities
        clean = clean.replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
        return clean.strip()
    
    def slugify(self, text):
        """Convert text to URL-friendly slug"""
        if not text:
            return ""
        # Convert to lowercase and replace spaces/special chars with hyphens
        slug = re.sub(r'[^\w\s-]', '', text.lower())
        slug = re.sub(r'[-\s]+', '-', slug)
        return slug.strip('-')
    
    def migrate_abilities(self):
        """Import abilities from Draw Steel JSON files"""
        abilities_path = self.draw_steel_path / "src" / "packs" / "abilities"
        if not abilities_path.exists():
            logger.warning(f"Abilities path not found: {abilities_path}")
            return
            
        cursor = self.conn.cursor()
        count = 0
        
        # Skip folder files, only process ability files
        for json_file in abilities_path.rglob("*.json"):
            if json_file.name.startswith("folders_"):
                continue
                
            try:
                with open(json_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                # Skip if not an ability
                if data.get('type') != 'ability':
                    continue
                
                # Extract ability data
                ability_id = data.get('_id')
                name = data.get('name')
                system = data.get('system', {})
                source = system.get('source', {})
                
                # Build description from effect fields
                description_parts = []
                effect = system.get('effect', {})
                if effect.get('before'):
                    description_parts.append(self.clean_html(effect['before']))
                if effect.get('after'):
                    description_parts.append(self.clean_html(effect['after']))
                
                description = '\n\n'.join(filter(None, description_parts))
                
                cursor.execute("""
                    INSERT INTO abilities (
                        id, name, slug, description, image_url,
                        source_book, source_page, source_license, source_revision,
                        ability_type, resource_cost, system_data
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (slug) DO UPDATE SET
                        name = EXCLUDED.name,
                        description = EXCLUDED.description,
                        system_data = EXCLUDED.system_data,
                        updated_at = NOW()
                """, (
                    ability_id, name, 
                    system.get('_dsid') or self.slugify(name),
                    description, data.get('img'),
                    source.get('book'), self.parse_page(source.get('page')),
                    source.get('license'), source.get('revision'),
                    system.get('type'), self.extract_resource_cost(system),
                    Json(system)
                ))
                count += 1
                
            except Exception as e:
                logger.error(f"Error processing {json_file}: {e}")
        
        self.conn.commit()
        logger.info(f"Imported {count} abilities")
    
    def migrate_classes(self):
        """Import classes from Draw Steel JSON files"""
        classes_path = self.draw_steel_path / "src" / "packs" / "classes"
        if not classes_path.exists():
            logger.warning(f"Classes path not found: {classes_path}")
            return
            
        cursor = self.conn.cursor()
        count = 0
        
        for json_file in classes_path.rglob("*.json"):
            if json_file.name.startswith("folders_"):
                continue
                
            try:
                with open(json_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                if data.get('type') != 'class':
                    continue
                
                # Extract class data
                class_id = data.get('_id')
                name = data.get('name')
                system = data.get('system', {})
                source = system.get('source', {})
                
                description = self.clean_html(system.get('description', {}).get('value', ''))
                stamina = system.get('stamina', {})
                
                cursor.execute("""
                    INSERT INTO classes (
                        id, name, slug, description, image_url,
                        source_book, source_page, source_license, source_revision,
                        heroic_resource_name, base_stamina, stamina_per_level, 
                        base_recoveries, system_data
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (slug) DO UPDATE SET
                        name = EXCLUDED.name,
                        description = EXCLUDED.description,
                        system_data = EXCLUDED.system_data,
                        updated_at = NOW()
                """, (
                    class_id, name,
                    system.get('_dsid') or self.slugify(name),
                    description, data.get('img'),
                    source.get('book'), self.parse_page(source.get('page')),
                    source.get('license'), source.get('revision'),
                    system.get('primary'), stamina.get('starting'),
                    stamina.get('level'), system.get('recoveries'),
                    Json(system)
                ))
                count += 1
                
            except Exception as e:
                logger.error(f"Error processing {json_file}: {e}")
        
        self.conn.commit()
        logger.info(f"Imported {count} classes")
    
    def migrate_kits(self):
        """Import kits from Draw Steel JSON files"""
        kits_path = self.draw_steel_path / "src" / "packs" / "character-options" / "Kits_IHZh1CqtnYYID2QA"
        if not kits_path.exists():
            logger.warning(f"Kits path not found: {kits_path}")
            return
            
        cursor = self.conn.cursor()
        count = 0
        
        for json_file in kits_path.glob("kit_*.json"):
            try:
                with open(json_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                # Extract kit data
                kit_id = data.get('_id')
                name = data.get('name')
                system = data.get('system', {})
                source = system.get('source', {})
                
                description = self.clean_html(system.get('description', {}).get('value', ''))
                
                cursor.execute("""
                    INSERT INTO kits (
                        id, name, slug, description, image_url,
                        source_book, source_page, source_license, source_revision,
                        system_data
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (slug) DO UPDATE SET
                        name = EXCLUDED.name,
                        description = EXCLUDED.description,
                        system_data = EXCLUDED.system_data,
                        updated_at = NOW()
                """, (
                    kit_id, name,
                    system.get('_dsid') or self.slugify(name),
                    description, data.get('img'),
                    source.get('book'), self.parse_page(source.get('page')),
                    source.get('license'), source.get('revision'),
                    Json(system)
                ))
                count += 1
                
            except Exception as e:
                logger.error(f"Error processing {json_file}: {e}")
        
        self.conn.commit()
        logger.info(f"Imported {count} kits")
    
    def parse_page(self, page_str):
        """Parse page number from string"""
        if not page_str:
            return None
        try:
            return int(str(page_str).strip())
        except (ValueError, TypeError):
            return None
    
    def extract_resource_cost(self, system):
        """Extract resource cost from system data"""
        spend = system.get('spend', {})
        if isinstance(spend, dict):
            value = spend.get('value')
            if value is not None:
                try:
                    return int(value)
                except (ValueError, TypeError):
                    pass
        return None
    
    def run_migration(self):
        """Run the complete migration process"""
        logger.info("Starting Draw Steel SRD data migration")
        self.connect_db()
        
        try:
            logger.info("Migrating abilities...")
            self.migrate_abilities()
            
            logger.info("Migrating classes...")
            self.migrate_classes()
            
            logger.info("Migrating kits...")
            self.migrate_kits()
            
            logger.info("Migration completed successfully")
        except Exception as e:
            logger.error(f"Migration failed: {e}")
            self.conn.rollback()
            raise
        finally:
            if self.conn:
                self.conn.close()

if __name__ == "__main__":
    import os
    from dotenv import load_dotenv
    
    load_dotenv()
    
    db_url = os.getenv("DATABASE_URL")
    draw_steel_path = os.getenv("DRAW_STEEL_PATH", "./draw-steel")
    
    if not db_url:
        logger.error("DATABASE_URL environment variable required")
        sys.exit(1)
    
    migrator = DrawSteelMigrator(db_url, draw_steel_path)
    migrator.run_migration()