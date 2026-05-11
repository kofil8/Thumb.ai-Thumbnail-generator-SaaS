"""Add missing columns to the user table."""

import os
import sqlalchemy
from sqlalchemy import create_engine, text

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:kofil@localhost:5432/thumbnail-maker")

def add_columns():
    engine = create_engine(DATABASE_URL)
    with engine.connect() as conn:
        rows = conn.execute(text("""
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'user'
        """)).fetchall()
        existing_columns = {row[0] for row in rows}

        columns_to_add = [
            ("first_name", "VARCHAR"),
            ("last_name", "VARCHAR"),
            ("gender", "VARCHAR"),
            ("age", "INTEGER"),
            ("credits", "INTEGER NOT NULL DEFAULT 2"),
        ]

        added_any = False
        for column_name, column_type in columns_to_add:
            if column_name in existing_columns:
                continue

            conn.execute(text(f'ALTER TABLE "user" ADD COLUMN {column_name} {column_type}'))
            print(f"Added {column_name}")
            added_any = True

        if added_any:
            conn.commit()
            print("Migration complete.")
        else:
            print("Columns already exist.")

if __name__ == "__main__":
    add_columns()
