import os

from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect, text

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:kofil@localhost:5432/thumbnail-maker")


def add_column_if_missing(connection, table_name: str, column_name: str, definition: str):
    inspector = inspect(connection)
    columns = {column["name"] for column in inspector.get_columns(table_name)}
    if column_name not in columns:
        connection.execute(text(f'ALTER TABLE "{table_name}" ADD COLUMN {column_name} {definition}'))
        print(f"Added {table_name}.{column_name}")
    else:
        print(f"Skipped {table_name}.{column_name}")


def main():
    engine = create_engine(DATABASE_URL)
    with engine.begin() as connection:
        add_column_if_missing(connection, "user", "stripe_customer_id", "VARCHAR")
        add_column_if_missing(connection, "user", "subscription_status", "VARCHAR")
        add_column_if_missing(connection, "user", "plan_name", "VARCHAR NOT NULL DEFAULT 'free'")
        add_column_if_missing(connection, "user", "credit_entitlement", "INTEGER NOT NULL DEFAULT 2")

        add_column_if_missing(connection, "job", "topic", "VARCHAR NOT NULL DEFAULT ''")
        add_column_if_missing(connection, "job", "title_text", "VARCHAR")
        add_column_if_missing(connection, "job", "audience", "VARCHAR")
        add_column_if_missing(connection, "job", "emotion", "VARCHAR")
        add_column_if_missing(connection, "job", "color_mood", "VARCHAR")
        add_column_if_missing(connection, "job", "platform", "VARCHAR NOT NULL DEFAULT 'youtube'")
        add_column_if_missing(connection, "job", "selected_styles", "JSONB NOT NULL DEFAULT '[]'::jsonb")


if __name__ == "__main__":
    main()
