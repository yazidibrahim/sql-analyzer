import os
from dotenv import load_dotenv
import psycopg2 as psycopg

load_dotenv()

def get_conn(config: dict = None):
    """
    Get a PostgreSQL connection.
    - If config is provided (dict with host, port, dbname, user, password), use it.
    - Otherwise, fall back to environment variables from .env.
    """
    if config:
        return psycopg.connect(
            host=config.get("host", os.getenv("PGHOST")),
            port=config.get("port", os.getenv("PGPORT")),
            dbname=config.get("database", os.getenv("PGDATABASE")),
            user=config.get("user", os.getenv("PGUSER")),
            password=config.get("password", os.getenv("PGPASSWORD")),
        )
    else:
        return psycopg.connect(
            host=os.getenv("PGHOST"),
            port=os.getenv("PGPORT"),
            dbname=os.getenv("PGDATABASE"),
            user=os.getenv("PGUSER"),
            password=os.getenv("PGPASSWORD"),
        )

def get_relation_info(conn, relation_name: str):
    """Return relation type, indexes, and constraints for a given relation."""
    query = """
    WITH rel AS (
    SELECT c.oid, c.relname, c.relkind, n.nspname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relname = %s
)
SELECT 
    r.relname,
    CASE r.relkind
        WHEN 'r' THEN 'table'
        WHEN 'v' THEN 'view'
        WHEN 'm' THEN 'materialized view'
        WHEN 'i' THEN 'index'
        ELSE r.relkind::text
    END AS reltype,
    COALESCE((
        SELECT json_agg(indexname)
        FROM pg_indexes
        WHERE tablename = r.relname
    ), '[]') AS indexes,
    COALESCE((
        SELECT json_agg(conname || ':' || contype)
        FROM pg_constraint
        WHERE conrelid = r.oid
    ), '[]') AS constraints,
    COALESCE(s.n_live_tup, 0) AS live_tuples,
    COALESCE(s.n_dead_tup, 0) AS dead_tuples,
    pg_size_pretty(pg_total_relation_size(r.oid)) AS total_size,
    pg_size_pretty(pg_relation_size(r.oid)) AS table_size,
    pg_size_pretty(pg_indexes_size(r.oid)) AS indexes_size
FROM rel r
LEFT JOIN pg_stat_all_tables s ON s.relid = r.oid;
    """
    with conn.cursor() as cur:
        cur.execute(query, (relation_name,))
        return cur.fetchone()



def get_db_config(conn):
    """Retrieve current PostgreSQL configuration settings."""
    query = """
    SELECT name, setting, unit, context
    FROM pg_settings
    WHERE name IN (
        'work_mem', 'shared_buffers', 'maintenance_work_mem', 'effective_cache_size',
        'max_parallel_workers', 'checkpoint_timeout', 'wal_buffers', 'autovacuum_naptime'
    );
    """
    with conn.cursor() as cur:
        cur.execute(query)
        return {row[0]: {"value": row[1], "unit": row[2] or "", "context": row[3]} for row in cur.fetchall()}