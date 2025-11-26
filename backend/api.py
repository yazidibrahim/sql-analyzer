from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from analyzer import SQLComplexityAnalyzer
from db import get_conn, get_relation_info, get_db_config
from sql_metadata import Parser
from dotenv import load_dotenv
import os
from openai import OpenAI
import json

load_dotenv()

# Initialize analyzer
analyzer = SQLComplexityAnalyzer()

# Database config (None → fall back to .env in get_conn)
db_config = None

# Load environment variables as fallback
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL")

app = FastAPI(title="Postgresql")

# ---------- CORS Middleware ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Schemas ----------
class ConnectionRequest(BaseModel):
    host: str
    port: int
    database: str
    user: str
    password: str

class QueryRequest(BaseModel):
    sql_query: str
    # openrouter_api_key: str | None = None  # Optional user-provided API key
    # openrouter_model: str | None = None    # Optional user-provided model

# ---------- Helpers ----------
def run_explain_and_relations(sql_query: str):
    """Run EXPLAIN JSON + fetch relation info"""
    if not db_config:
        raise Exception("No database connection. Call /connect first.")

    # Get EXPLAIN JSON
    with get_conn(db_config) as conn, conn.cursor() as cur:
        cur.execute("EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) " + sql_query)
        row = cur.fetchone()
        explain_result = row[0][0]

    # Collect relation info
    parser = Parser(sql_query)
    relations = []
    with get_conn(db_config) as conn:
        for rel in parser.tables:
            try:
                info = get_relation_info(conn, rel)
                if info:
                    relations.append({
                        "relname": info[0],
                        "reltype": info[1],
                        "indexes": info[2],
                        "constraints": info[3],
                        "live_tup": info[4],
                        "dead_tup": info[5],
                        "total_size": info[6],
                        "table_size": info[7],
                        "indexes_size": info[8],
                    })
            except Exception as e:
                relations.append({"relation": rel, "error": str(e)})
    # Get current configuration
    with get_conn(db_config) as conn:
        config = get_db_config(conn)

    return explain_result, relations, config

# ---------- Endpoints ----------
@app.post("/connect")
def connect_db(req: ConnectionRequest):
    """Test DB connection and save config"""
    global db_config
    try:
        cfg = {
            "host": req.host,
            "port": req.port,
            "database": req.database,
            "user": req.user,
            "password": req.password,
        }
        with get_conn(cfg) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT version();")
                version = cur.fetchone()[0]
        db_config = cfg
        return {"status": "ok", "version": version}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze")
def analyze_query(req: QueryRequest):
    """Run EXPLAIN + complexity analysis"""
    try:
        explain_result, relations, config = run_explain_and_relations(req.sql_query)
        return analyzer.analyze_query(req.sql_query, explain_result, relations, config)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/optimize")
def optimize_query(req: QueryRequest):
    """Generate AI-optimized query"""
    try:
        explain_result, relations, config = run_explain_and_relations(req.sql_query)
        optimized = analyzer.generate_optimized_query(req.sql_query, explain_result, relations)
        return {"optimized_query": optimized}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/recommend")
def recommend_query(req: QueryRequest):
    """AI-powered recommendations"""
    try:
        explain_result, relations, config = run_explain_and_relations(req.sql_query)
        recs = analyzer.generate_ai_recommendations(req.sql_query, explain_result, relations)
        return {"recommendations": recs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



