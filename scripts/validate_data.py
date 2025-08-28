#!/usr/bin/env python3
"""
Draw Steel Beyond - Data Validation Script
Validates the integrity of imported Draw Steel data
"""

import os
import sys
import psycopg2
import logging
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DrawSteelValidator:
    def __init__(self, db_url):
        self.db_url = db_url
        self.conn = None
        
    def connect_db(self):
        """Connect to PostgreSQL database"""
        try:
            self.conn = psycopg2.connect(self.db_url)
            logger.info("Database connection established")
        except Exception as e:
            logger.error(f"Database connection failed: {e}")
            sys.exit(1)
    
    def validate_tables_exist(self):
        """Check that all required tables exist"""
        cursor = self.conn.cursor()
        
        required_tables = [
            'ancestries', 'ancestry_traits', 'classes', 'subclasses',
            'abilities', 'kits', 'class_advancements', 'characters',
            'character_ancestry_traits', 'character_abilities',
            'campaigns', 'campaign_characters'
        ]
        
        cursor.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_type = 'BASE TABLE'
        """)
        
        existing_tables = [row[0] for row in cursor.fetchall()]
        missing_tables = [table for table in required_tables if table not in existing_tables]
        
        if missing_tables:
            logger.error(f"Missing tables: {missing_tables}")
            return False
        else:
            logger.info(f"All {len(required_tables)} required tables exist")
            return True
    
    def validate_data_counts(self):
        """Check data counts in each table"""
        cursor = self.conn.cursor()
        
        tables_to_check = ['ancestries', 'classes', 'abilities', 'kits']
        
        for table in tables_to_check:
            cursor.execute(f"SELECT COUNT(*) FROM {table}")
            count = cursor.fetchone()[0]
            logger.info(f"{table}: {count} records")
            
            if count == 0:
                logger.warning(f"Table {table} is empty - consider running data migration")
    
    def validate_foreign_keys(self):
        """Check foreign key integrity"""
        cursor = self.conn.cursor()
        
        # Check for orphaned records
        checks = [
            ("ancestry_traits", "ancestry_id", "ancestries", "id"),
            ("subclasses", "class_id", "classes", "id"),
            ("class_advancements", "class_id", "classes", "id"),
            ("characters", "ancestry_id", "ancestries", "id"),
            ("characters", "class_id", "classes", "id"),
            ("characters", "subclass_id", "subclasses", "id"),
            ("characters", "kit_id", "kits", "id"),
        ]
        
        orphan_count = 0
        for child_table, fk_column, parent_table, pk_column in checks:
            cursor.execute(f"""
                SELECT COUNT(*) FROM {child_table} c
                WHERE c.{fk_column} IS NOT NULL
                AND NOT EXISTS (
                    SELECT 1 FROM {parent_table} p 
                    WHERE p.{pk_column} = c.{fk_column}
                )
            """)
            
            orphans = cursor.fetchone()[0]
            if orphans > 0:
                logger.warning(f"Found {orphans} orphaned records in {child_table}.{fk_column}")
                orphan_count += orphans
        
        if orphan_count == 0:
            logger.info("All foreign key constraints are satisfied")
        return orphan_count == 0
    
    def validate_required_fields(self):
        """Check that required fields are not null where they shouldn't be"""
        cursor = self.conn.cursor()
        
        required_field_checks = [
            ("ancestries", "name"),
            ("ancestries", "slug"),
            ("classes", "name"),
            ("classes", "slug"),
            ("abilities", "name"),
            ("abilities", "slug"),
            ("kits", "name"),
            ("kits", "slug"),
            ("characters", "name"),
        ]
        
        null_count = 0
        for table, field in required_field_checks:
            cursor.execute(f"SELECT COUNT(*) FROM {table} WHERE {field} IS NULL OR {field} = ''")
            nulls = cursor.fetchone()[0]
            if nulls > 0:
                logger.warning(f"Found {nulls} null/empty {field} values in {table}")
                null_count += nulls
        
        if null_count == 0:
            logger.info("All required fields are properly populated")
        return null_count == 0
    
    def run_validation(self):
        """Run the complete validation process"""
        logger.info("Starting Draw Steel data validation")
        self.connect_db()
        
        try:
            all_valid = True
            
            # Run validation checks
            if not self.validate_tables_exist():
                all_valid = False
            
            self.validate_data_counts()
            
            if not self.validate_foreign_keys():
                all_valid = False
            
            if not self.validate_required_fields():
                all_valid = False
            
            if all_valid:
                logger.info("✅ All validation checks passed!")
            else:
                logger.error("❌ Some validation checks failed")
                
            return all_valid
            
        except Exception as e:
            logger.error(f"Validation failed: {e}")
            return False
        finally:
            if self.conn:
                self.conn.close()

if __name__ == "__main__":
    load_dotenv()
    
    db_url = os.getenv("DATABASE_URL")
    
    if not db_url:
        logger.error("DATABASE_URL environment variable required")
        sys.exit(1)
    
    validator = DrawSteelValidator(db_url)
    success = validator.run_validation()
    
    sys.exit(0 if success else 1)