#!/usr/bin/env python3
"""
Apply SRD Migration to Supabase Database
This script applies the generated SQL migration in smaller chunks to avoid size limits.
"""

import logging
from pathlib import Path
import re

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def split_sql_file():
    """Split the large SQL file into smaller chunks"""
    sql_file = Path("database/srd_data_import.sql")
    
    with open(sql_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Split by INSERT statements
    statements = content.split('INSERT INTO')
    
    # Keep the header
    header = statements[0]
    inserts = statements[1:]  # Skip the first empty part
    
    logger.info(f"Found {len(inserts)} INSERT statements")
    
    # Create chunks of 50 statements each
    chunk_size = 50
    chunks = []
    
    for i in range(0, len(inserts), chunk_size):
        chunk_statements = inserts[i:i + chunk_size]
        
        # Reconstruct the INSERT statements
        chunk_content = header if i == 0 else "-- Continuation of SRD data import\n\n"
        
        for stmt in chunk_statements:
            chunk_content += "INSERT INTO" + stmt
        
        chunks.append(chunk_content)
    
    # Write chunks to separate files
    output_dir = Path("database/chunks")
    output_dir.mkdir(exist_ok=True)
    
    chunk_files = []
    for i, chunk in enumerate(chunks, 1):
        chunk_file = output_dir / f"chunk_{i:02d}.sql"
        with open(chunk_file, 'w', encoding='utf-8') as f:
            f.write(chunk)
        chunk_files.append(chunk_file)
        logger.info(f"Created {chunk_file}")
    
    return chunk_files

def main():
    """Main execution"""
    try:
        chunk_files = split_sql_file()
        
        logger.info(f"✅ Successfully split migration into {len(chunk_files)} chunks")
        logger.info("\nTo apply the migration:")
        logger.info("1. Go to your Supabase Dashboard > SQL Editor")
        logger.info("2. Execute each chunk file in order:")
        
        for i, chunk_file in enumerate(chunk_files, 1):
            logger.info(f"   {i}. {chunk_file.name}")
        
        logger.info("\nAlternatively, you can execute all chunks using a PostgreSQL client:")
        for chunk_file in chunk_files:
            logger.info(f"   psql -h your-host -d your-db -f {chunk_file}")
        
    except Exception as e:
        logger.error(f"Error: {e}")
        raise

if __name__ == "__main__":
    main()