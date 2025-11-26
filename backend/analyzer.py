import re
import math
import json
from typing import Dict, Optional, List, Union
from dataclasses import dataclass
from enum import Enum
from groq import Groq
from huggingface_hub import InferenceClient
import os
from openai import OpenAI
from dotenv import load_dotenv


# Load environment variables
load_dotenv()
hf_client = InferenceClient(provider="featherless-ai", api_key=os.environ["HF_API_TOKEN"])
groq_client = Groq(api_key=os.environ["GROQ_API_TOKEN"])




# # Load environment variables
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
OPENROUTER_MODEL = os.getenv("OPENROUTER_MODEL")
# # Initialize OpenAI client with OpenRouter as backend
client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=OPENROUTER_API_KEY,
)





# Complexity level indicator
class ComplexityLevel(Enum):
    TRIVIAL = "Trivial"
    SIMPLE = "Simple"
    MODERATE = "Moderate"
    COMPLEX = "Complex"
    HIGH = "High"
    VERY_HIGH = "Very High"

# Complexity metrics initialization
@dataclass
class ComplexityMetrics:
    """Comprehensive SQL complexity metrics"""
    joins: int = 0
    subqueries: int = 0
    nested_subquery_depth: int = 0
    ctes: int = 0
    recursive_ctes: int = 0
    window_functions: int = 0
    aggregates: int = 0
    having_clauses: int = 0
    group_by: int = 0
    sorts: int = 0
    distinct_operations: int = 0
    set_operations: int = 0  # UNION, INTERSECT, EXCEPT
    case_expressions: int = 0
    advanced_functions: int = 0  # JSON, XML, regex functions
    correlated_subqueries: int = 0
    tables_referenced: int = 0
    where_conditions: int = 0

class PlanPerformanceAnalyzer:
    def __init__(self, plan: dict, config: dict):
        # Store both raw JSON and the root plan node
        self.raw_plan = plan
        self.plan = plan.get('Plan', plan)
        self.config = config

        
    # def pg_conf(self):
    #     return self.config

    # def pg_conf(self):
    #     # Get config values with fallback to defaults if not found
    #     work_mem = int(config.get("work_mem", {"value": "4", "unit": "MB"})["value"])
    #     shared_buffers = int(config.get("shared_buffers", {"value": "128", "unit": "MB"})["value"])
    #     maintenance_work_mem = int(config.get("maintenance_work_mem", {"value": "64", "unit": "MB"})["value"])
    #     effective_cache_size = int(config.get("effective_cache_size", {"value": "4096", "unit": "MB"})["value"])
    #     max_parallel_workers = int(config.get("max_parallel_workers", {"value": "8"})["value"])
    #     checkpoint_timeout = config.get("checkpoint_timeout", {"value": "5min"})["value"]
    #     wal_buffers = config.get("wal_buffers", {"value": "-1"})["value"]  # -1 means based on shared_buffers
    #     autovacuum_naptime = config.get("autovacuum_naptime", {"value": "1min"})["value"]
   
    #     return {
    #         "work_mem_mb": work_mem,
    #         "shared_buffers_mb": shared_buffers,
    #         "maintenance_work_mem_mb": maintenance_work_mem,
    #         "effective_cache_size_mb": effective_cache_size,
    #         "max_parallel_workers": max_parallel_workers,
    #         "checkpoint_timeout": checkpoint_timeout,
    #         "wal_buffers": wal_buffers,
    #         "autovacuum_naptime": autovacuum_naptime
    #     }
   
   
    def analyze(self):
        # pg_conf()
        # Prefer top-level Execution Time, fallback to root node's Actual Total Time
        execution_time = self.raw_plan.get('Execution Time', self.plan.get('Actual Total Time', 0))

        startup_metrics = self._extract_actual_startup_metrics(self.plan)
        analyse_plan = self.analyze_plan_timings(self.plan)
        row_metrics = self._calculate_total_tuples_processed(self.plan)
        cost_metrics = self._extract_cost_metrics(self.plan)
        io_metrics = self._extract_io_metrics(self.plan)
        parallel_metrics = self._extract_parallel_metrics(self.plan)
        complexity_metrics = self._calculate_complexity_metrics(self.plan)
        parallel_metrics_breakdown = self.parallel_metrics(self.plan)
        # Normalize scores using end-to-end execution time
        execution_time_score = self._score_execution_time(execution_time)
        startup_score = self._score_startup_time(startup_metrics)
        row_efficiency_score = self._score_row_efficiency(row_metrics, execution_time)
        io_score = self._score_io(io_metrics)
        # parallel_score = self._score_parallelization(parallel_metrics, execution_time)
        planning_score = self._score_planning_time(cost_metrics)

        overall_score = self._calculate_overall_score(
            execution_time_score, startup_score, row_efficiency_score,
            io_score, planning_score
        )
        grade = self._assign_grade(overall_score)
        con = self.config

        return {
            'startup_metrics': startup_metrics,
            'analyse_plan': analyse_plan,
            'row_metrics': row_metrics,
            'cost_metrics': cost_metrics,
            'io_metrics': io_metrics,
            'parallel_metrics': parallel_metrics,
            'parallel_metrics_breakdown': parallel_metrics_breakdown,
            'complexity_metrics': complexity_metrics,
            'config': con,
            'scores': {
                'execution_time': execution_time,
                'execution_time_score': execution_time_score,
                'startup_score': startup_score,
                'row_efficiency_score': row_efficiency_score,
                'io_score': io_score,
                # 'parallel_score': parallel_score,
                'planning_score': planning_score,
                'overall_score': overall_score,
                'grade': grade
            }
        }

    # def pg_conf(self,config):{
    #     return config
    # }
    # ------------------------------
    # Recursive metric extractors
    # ------------------------------
    def _extract_actual_startup_metrics(self, plan):
        """Collect both max node timings and aggregated totals."""
        root_total_time = plan.get('Actual Total Time', 0)
        metrics = {
            'total_startup_time': 0,
            'total_exec_time': 0,
            'max_startup': 0,
            'max_total': 0,
            'max_node': None,
            'lag_node': None
        }

        def recurse(node):
            nonlocal metrics
            s = node.get('Actual Startup Time', 0)
            t = node.get('Actual Total Time', 0)
            metrics['total_startup_time'] += s
            metrics['total_exec_time'] += t
            if s > metrics['max_startup']:
                metrics['max_startup'] = s
                metrics['max_node'] = node.get('Node Type')
            if t > metrics['max_total']:
                metrics['max_total'] = t
                metrics['lag_node'] = node.get('Node Type')
            for sub in node.get('Plans', []):
                recurse(sub)

        recurse(plan)
        metrics['root_total_time'] = root_total_time
        return metrics

    def _calculate_total_tuples_processed(self, plan):
        """Calculate total tuples processed across all nodes and compute work amplification."""
        total_tuples = 0

        def recurse(node):
            nonlocal total_tuples
            total_tuples += node.get('Actual Rows', 0)
            for sub in node.get('Plans', []):
                recurse(sub)

        recurse(plan)

        final_output_rows = plan.get('Actual Rows', 0)
        amplification_ratio = (total_tuples / final_output_rows) if final_output_rows else None
        amplification_percent = ((amplification_ratio - 1) * 100) if amplification_ratio and amplification_ratio > 1 else 0
        return {
            "final_output_rows": final_output_rows,
            "total_tuples_processed": total_tuples,
            "work_amplification_ratio": round(amplification_ratio, 3) if amplification_ratio else None,
            "work_amplification_percent": round(amplification_percent, 2)
        }

    def _extract_cost_metrics(self, plan):
        root_actual_rows = plan.get('Actual Rows', 0)
        root_plan_rows = plan.get('Plan Rows', 0)  

        misestimationRatio = root_actual_rows / root_plan_rows if root_plan_rows else None
        misestimationPercent = 100 / max(misestimationRatio, 1 / misestimationRatio) if misestimationRatio else None


        return {
            'total_cost': plan.get('Total Cost', 0),
            'startup_cost': plan.get('Startup Cost', 0),
            'plan_rows': plan.get('Plan Rows', 0),
            'actual_rows': plan.get('Actual Rows', 0),
            'row_misestimation_percent': misestimationPercent,
        }

    def analyze_plan_timings(self, plan):
        """
        Flatten an EXPLAIN ANALYZE JSON plan into a list of nodes with
        estimated/actual rows, timings, cost, and additional metrics, and build a
        hierarchical structure with children for frontend tree visualization.
        """
        root_total_time = plan.get('Actual Total Time', 0)
        root_total_cost = plan.get('Total Cost', 0)

        nodes = []  # List to hold all nodes
        node_id_counter = [0]  # Simple counter to give unique IDs
        node_map = {}  # Map to store nodes by id for linking children

        def recurse(node, parent_id=None, is_root=False):
            node_id_counter[0] += 1
            node_id = node_id_counter[0]

            est_rows = node.get("Plan Rows", 0)
            act_rows = node.get("Actual Rows", 0)
            est_startup = node.get("Startup Cost", 0)

            # Row misestimation (avoid div-by-zero)
            row_misestimation = (act_rows / est_rows) if est_rows else None
            row_predict_accuracy = 100 / max(row_misestimation, 1 / row_misestimation) if row_misestimation else None

            # Extract additional metrics from the plan
            current_node = {
                "id": node_id,
                "node_type": node.get("Node Type"),
                "startup_cost": est_startup,
                "total_cost": node.get("Total Cost", 0),
                "plan_rows": est_rows,
                "actual_startup_time": node.get("Actual Startup Time", 0),
                "actual_total_time": node.get("Actual Total Time", 0),
                "actual_rows": act_rows,
                "row_prediction_accuracy": row_predict_accuracy,
                "percent_of_total_time": (
                    (node.get("Actual Total Time", 0) / root_total_time * 100)
                    if root_total_time else 0
                ),
                "parent_id": parent_id,  # Store parent as ID instead of Node Type
                "children": [],  # Initialize children array
                "workers_planned": node.get("Workers Planned", 0),
                "workers_launched": node.get("Workers Launched", 0),
                "shared_hit_blocks": node.get("Shared Hit Blocks", 0),
                "shared_read_blocks": node.get("Shared Read Blocks", 0),
                "shared_dirtied_blocks": node.get("Shared Dirtied Blocks", 0),
                "shared_written_blocks": node.get("Shared Written Blocks", 0),
                "local_hit_blocks": node.get("Local Hit Blocks", 0),
                "local_read_blocks": node.get("Local Read Blocks", 0),
                "local_dirtied_blocks": node.get("Local Dirtied Blocks", 0),
                "local_written_blocks": node.get("Local Written Blocks", 0),
                "temp_read_blocks": node.get("Temp Read Blocks", 0),
                "temp_written_blocks": node.get("Temp Written Blocks", 0),
                "filter": node.get("Filter"),
                "rows_removed_by_filter": node.get("Rows Removed by Filter", 0),
                "parallel_aware": node.get("Parallel Aware", False),
                "async_capable": node.get("Async Capable", False),
                "relation_name": node.get("Relation Name"),
                "sort_method": node.get("Sort Method"),
                "sort_space_used": node.get("Sort Space Used", 0),
                "sort_space_type": node.get("Sort Space Type"),
                "alias": node.get("Alias"),
                "parent_relationship": node.get("Parent Relationship")
            }

            nodes.append(current_node)
            node_map[node_id] = current_node  # Store in map for later linking

            # Recurse into children
            for sub in node.get("Plans", []):
                recurse(sub, node_id)

        recurse(plan, is_root=True)

        # Link children to their parents
        for node in nodes:
            if node["parent_id"] is not None:
                parent_node = node_map.get(node["parent_id"])
                if parent_node:
                    parent_node["children"].append(node)

        # Filter out root nodes (those with no parent)
        root_nodes = [node for node in nodes if node["parent_id"] is None]

        return {
            "root_total_time": root_total_time,
            "root_total_cost": root_total_cost,
            "nodes": root_nodes  # Return only root nodes, children are nested
        }


    def _extract_io_metrics(self, plan):
        io_data = {'shared_hit_blocks': 0, 'shared_read_blocks': 0, 'shared_dirtied_blocks': 0, 'shared_written_blocks': 0, 'local_hit_blocks': 0, 'local_read_blocks': 0, 'local_dirtied_blocks': 0, 'local_written_blocks': 0, 'temp_read_blocks': 0, 'temp_written_blocks': 0}

        def recurse(node):
            io_data['shared_hit_blocks'] += node.get('Shared Hit Blocks', 0)
            io_data['shared_read_blocks'] += node.get('Shared Read Blocks', 0)
            io_data['shared_dirtied_blocks'] += node.get('Shared Dirtied Blocks', 0)
            io_data['shared_written_blocks'] += node.get('Shared Written Blocks', 0)
            io_data['local_hit_blocks'] += node.get('Local Hit Blocks', 0)
            io_data['local_read_blocks'] += node.get('Local Read Blocks', 0)
            io_data['local_dirtied_blocks'] += node.get('Local Dirtied Blocks', 0)
            io_data['local_written_blocks'] += node.get('Local Written Blocks', 0)
            io_data['temp_read_blocks'] += node.get('Temp Read Blocks', 0)
            io_data['temp_written_blocks'] += node.get('Temp Written Blocks', 0)

            for sub in node.get('Plans', []):
                recurse(sub)

        recurse(plan)
        return io_data

    def parallel_metrics(self, plan): 
        metrics = {'workers_planned': 0, 'workers_launched': 0, 'parallel_operations': 0} 
        def recurse(node): 
            if 'Workers Planned' in node: 
                metrics['workers_planned'] += node.get('Workers Planned', 0) 
                metrics['parallel_operations'] += 1
            if 'Workers Launched' in node: 
                metrics['workers_launched'] += node.get('Workers Launched', 0) 
                metrics['parallel_operations'] += 1 
            for sub in node.get('Plans', []):
                recurse(sub)
        recurse(plan) 
        return metrics


    def _extract_parallel_metrics(self, plan):
        metrics = {
            'entry_points': [],         # Gather / Gather Merge
            'parallel_aware_ops': [],   # Nodes with Parallel Aware = true
            'worker_executed_ops': []   # Nodes inside workers (may or may not have Workers[])
        }

        def recurse(node, inside_parallel=False):
            node_type = node.get("Node Type", "")

            # 1. Parallel entry points
            if node_type in ("Gather", "Gather Merge"):
                metrics['entry_points'].append({
                    'node_type': node_type,
                    'workers_planned': node.get('Workers Planned', 0),
                    'workers_launched': node.get('Workers Launched', 0),
                })
                inside_parallel = True

            # 2. Parallel-aware operators
            if node.get("Parallel Aware"):
                metrics['parallel_aware_ops'].append({
                    'node_type': node_type
                })

            # 3. Worker-executed operators (inside parallel subtree)
            if inside_parallel and node_type not in ("Gather", "Gather Merge"):
                op_info = {'node_type': node_type}
                if 'Workers' in node:
                    op_info['worker_count'] = len(node['Workers'])
                    op_info['worker_stats'] = node['Workers']
                metrics['worker_executed_ops'].append(op_info)

            # Recurse
            for sub in node.get('Plans', []):
                recurse(sub, inside_parallel)

        recurse(plan)
        return metrics

    def _calculate_complexity_metrics(self, plan):
        node_types = set()

        def recurse(node):
            node_types.add(node.get('Node Type'))
            for sub in node.get('Plans', []):
                recurse(sub)

        recurse(plan)
        return {'distinct_node_types': len(node_types)}

    # ------------------------------
    # Scoring Functions
    # ------------------------------
    def _score_execution_time(self, total_time):
        if total_time <= 50:
            return 100
        elif total_time <= 500:
            return 80
        elif total_time <= 2000:
            return 60
        else:
            return 30

    def _score_startup_time(self, metrics):
        if metrics['max_total']  == 0:
            return 100
        ratio = metrics['max_startup'] / metrics['max_total'] 
        return max(0, 100 - ratio * 100)

    def _score_row_efficiency(self, row_metrics, execution_time):
        if execution_time == 0:
            return 100
        rows_per_ms = row_metrics['total_tuples_processed'] / execution_time
        if rows_per_ms > 1000:
            return 100
        elif rows_per_ms > 100:
            return 80
        elif rows_per_ms > 10:
            return 60
        else:
            return 30

    def _score_io(self, io_metrics):
        reads = io_metrics['shared_read_blocks']
        if reads == 0:
            return 100
        elif reads < 1000:
            return 80
        elif reads < 10000:
            return 60
        else:
            return 20

    # def _score_parallelization(self, metrics, total_time):
    #     if metrics['entry'] == 0:
    #         return 100 if total_time < 100 else 60
    #     ratio = metrics['workers_launched'] / max(metrics['workers_planned'], 1)
    #     return 100 if ratio == 1 else 70

    def _score_planning_time(self, metrics):
        return 80  # Future: compare Plan Rows vs. Actual Rows

    def _calculate_overall_score(self, *scores):
        weights = [0.5, 0.15, 0.15, 0.1, 0.05, 0.05]  # emphasize execution time
        return sum(s * w for s, w in zip(scores, weights))

    def _assign_grade(self, score):
        if score >= 90:
            return 'A'
        elif score >= 80:
            return 'B'
        elif score >= 70:
            return 'C'
        elif score >= 60:
            return 'D'
        return 'F'

class SQLComplexityAnalyzer:
    """Enhanced SQL Query Complexity Analyzer with EXPLAIN plan and performance scoring support"""

    def __init__(self):
        self.weights = {
            "joins": 8,
            "subqueries": 12,
            "nested_subquery_depth": 5,
            "ctes": 5,
            "recursive_ctes": 20,
            "window_functions": 10,
            "aggregates": 10,
            "having_clauses": 8,
            "group_by": 8,
            "sorts": 6,
            "distinct_operations": 4,
            "set_operations": 8,
            "case_expressions": 3,
            "advanced_functions": 6,
            "correlated_subqueries": 15,
            "tables_referenced": 2,
            "where_conditions": 1,
        }
        self.thresholds = {
            ComplexityLevel.TRIVIAL: 0,
            ComplexityLevel.SIMPLE: 15,
            ComplexityLevel.MODERATE: 35,
            ComplexityLevel.COMPLEX: 60,
            ComplexityLevel.HIGH: 85,
            ComplexityLevel.VERY_HIGH: 100
        }

    # def generate_optimized_query(self, sql_query: str, plan: dict, relations: list) -> str:
    #     """Use Qwen 7B for optimized query generation."""
    #     try:
    #         model = "llama-3.1-8b-instant"

    #         prompt = f"""
    #         You are a PostgreSQL query optimization expert.
    #         Rewrite the following SQL query to be more efficient while preserving the same result.

    #         ## Query
    #         {sql_query}

    #         ## Execution Plan (JSON)
    #         {json.dumps(plan, indent=2)}

    #         ## Relation Details
    #         {json.dumps(relations, indent=2)}

    #         ### Instructions:
    #         - Output strictly SQL (no explanations).
    #         - Optimize joins, indexes, CTEs if needed.
    #         - Keep semantics identical.
    #         """

    #         response = groq_client.chat.completions.create(
    #             model=model,
    #             messages=[
    #                 {"role": "system", "content": "You are an expert in PostgreSQL query optimization."},
    #                 {"role": "user", "content": prompt}
    #             ],
    #             temperature=0.6,
    #             max_completion_tokens=4096,
    #             top_p=0.95,
    #             reasoning_effort="default",
    #             stream=True,
    #             stop=None
    #         )
    #         return response.choices[0].message.content.strip()

    #     except Exception as e:
    #         return f"-- ❌ Error generating optimized query: {str(e)}"

    # def generate_ai_recommendations(self, sql_query: str, plan: dict, relations: list) -> list:
    #     # Use Hugging Face Groq-hosted Qwen model
    #     model_name = "Qwen/Qwen2.5-32B-Instruct"

    #     # Build prompt
    #     prompt = f"""
    #     You are a PostgreSQL performance tuning expert.
    #     Your ONLY task is to analyze the SQL query, its execution plan, and relation statistics.
        
    #     ✅ Provide **actionable optimization recommendations only**, focusing on:
    #     - Indexing (missing/composite indexes, index-only scans)
    #     - Join strategies (hash join vs nested loop vs merge join)
    #     - Sequential vs index scans
    #     - VACUUM / ANALYZE / autovacuum tuning
    #     - Partitioning or materialized views if relevant
    #     - Parallel query settings
    #     - Memory usage (temp file usage, work_mem, hash_mem_multiplier)
    #     - CTEs / query rewrite suggestions

    #     Use the execution plan metrics for insights:
    #     - If `Temp Read/Write Blocks` > 0 → suggest increasing `work_mem`
    #     - If `Shared Read Blocks` is high → suggest adding indexes / caching / re-checking joins
    #     - If `Parallel Aware` is false but rows are large → suggest enabling parallelism
    #     - If `Node Type` includes `Seq Scan` → check for missing indexes
    #     - If relation stats show many dead tuples → recommend VACUUM or autovacuum tuning

    #     Return recommendations as **short bullet points with High/Medium/Low priority**.

    #     ---

    #     SQL Query:
    #     {sql_query}

    #     Execution Plan (JSON):
    #     {json.dumps(plan, indent=2)}

    #     Relation Statistics:
    #     {json.dumps(relations, indent=2)}

    #     ---

    #     Recommendations (bullet points, each with priority level):
    #     """

    #     # Hugging Face Inference client
    #     response = hf_client.chat.completions.create(
    #         model=model_name,
    #         messages=[
    #             {"role": "system", "content": "You are a helpful assistant for PostgreSQL query optimization."},
    #             {"role": "user", "content": prompt},
    #         ],
    #     )

    #     # Extract text from chat response
    #     text = response.choices[0].message["content"]

    #     # Convert to list
    #     recs = [line.strip("-• ") for line in text.split("\n") if line.strip()]
    #     return recs
    # def get_openai_client(self, api_key: str | None = None, model: str | None = None) -> OpenAI:
    #     """Dynamically initialize OpenAI client with provided or default credentials."""
    #     api_key = api_key or os.getenv("OPENROUTER_API_KEY")
    #     model = model or os.getenv("OPENROUTER_MODEL")
    #     if not api_key:
    #         raise ValueError("API key is required for OpenRouter integration")
    #     return OpenAI(base_url="https://openrouter.ai/api/v1", api_key=api_key)

    def generate_optimized_query(self, sql_query: str, plan: dict, relations: list) -> str:
        """Generate optimized SQL using OpenRouter (Sonoma Sky Alpha)."""
        try:
            # client = self.get_openai_client(api_key, model)
            # if not OPENROUTER_API_KEY:
            #     return "-- ❌ Missing OPENROUTER_API_KEY. Please set it in your .env file."

            # Build the prompt
            user_prompt = f"""
            You are a PostgreSQL query optimization expert.
            Rewrite the following SQL query to be more efficient while preserving the same result.

            ## Query
            {sql_query}

            ## Execution Plan (JSON)
            {json.dumps(plan, indent=2)}

            ## Relation Details
            {json.dumps(relations, indent=2)}

            ### Instructions:
            - Output strictly SQL (no explanations).
            - Optimize joins, indexes, subqueries, and CTEs.
            - Ensure semantics remain identical.
            """

            # Call OpenRouter API
            completion = client.chat.completions.create(
                # extra_headers={
                #     "HTTP-Referer": "http://localhost:7860",  # Optional but good for analytics
                #     "X-Title": "PostgreSQL Analyzer",
                # },
                model=OPENROUTER_MODEL,
                messages=[
                    {"role": "system", "content": "You are a helpful PostgreSQL optimization assistant."},
                    {"role": "user", "content": user_prompt}
                ],
                # max_tokens=1200,
                # temperature=0.3
            )

            optimized_sql = completion.choices[0].message.content.strip()

            # Safety: ensure the model actually returned SQL
            # if not optimized_sql.lower().startswith(("select", "with", "insert", "update", "delete")):
            #     return f"-- ⚠️ Unexpected model output:\n{optimized_sql}"

            return optimized_sql

        except Exception as e:
            return f"-- ❌ Error generating optimized query: {str(e)}"


    def generate_ai_recommendations(self, sql_query: str, plan: dict, relations: list) -> list:
        # Use Hugging Face Groq-hosted Qwen model
        # model_name = "Qwen/Qwen2.5-32B-Instruct"
        # client = self.get_openai_client(api_key, model)
        # Build prompt
        prompt = f"""
        You are a PostgreSQL performance tuning expert.
        Your ONLY task is to analyze the SQL query, its execution plan, and relation statistics.
        
        ✅ Provide **actionable optimization recommendations only**, focusing on:
        - Indexing (missing/composite indexes, index-only scans)
        - Join strategies (hash join vs nested loop vs merge join)
        - Sequential vs index scans
        - VACUUM / ANALYZE / autovacuum tuning
        - Partitioning or materialized views if relevant
        - Parallel query settings
        - Memory usage (temp file usage, work_mem, hash_mem_multiplier)
        - CTEs / query rewrite suggestions

        Use the execution plan metrics for insights:
        - If `Temp Read/Write Blocks` > 0 → suggest increasing `work_mem`
        - If `Shared Read Blocks` is high → suggest adding indexes / caching / re-checking joins
        - If `Parallel Aware` is false but rows are large → suggest enabling parallelism
        - If `Node Type` includes `Seq Scan` → check for missing indexes
        - If relation stats show many dead tuples → recommend VACUUM or autovacuum tuning

        Return recommendations as **short bullet points with High/Medium/Low priority**.

        ---

        SQL Query:
        {sql_query}

        Execution Plan (JSON):
        {json.dumps(plan, indent=2)}

        Relation Statistics:
        {json.dumps(relations, indent=2)}

        ---

        Recommendations (bullet points, each with priority level):
        """

        # Hugging Face Inference client
        # client = InferenceClient(model=model_name)

        # Use chat API (not text_generation)
        response = client.chat.completions.create(
            model=OPENROUTER_MODEL,
            messages=[
                {"role": "system", "content": "You are a helpful PostgreSQL optimization assistant."},
                {"role": "user", "content": prompt}
            ],
        )

        print(response)

        # Extract text from chat response
        text = response.choices[0].message.content

        # Convert to list
        recs = [line.strip("-• ") for line in text.split("\n") if line.strip()]
        return recs



    def extract_sql_features(self, sql: str) -> ComplexityMetrics:
        """Extract comprehensive SQL features for complexity analysis"""
        sql_clean = self._normalize_sql(sql)
        metrics = ComplexityMetrics()

        metrics.joins = self._count_pattern(sql_clean, r'\b(?:INNER\s+|LEFT\s+|RIGHT\s+|FULL\s+|CROSS\s+)?JOIN\b')
        cte_pattern = r'(?:WITH(?!\s+RECURSIVE)\s+|,\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s+AS\s*\('
        metrics.ctes = self._count_pattern(sql_clean, cte_pattern)
        metrics.recursive_ctes = self._count_pattern(sql_clean, r'\bWITH\s+RECURSIVE\b')
        total_paren_selects = self._count_pattern(sql_clean, r'\(\s*SELECT\b')
        cte_count = metrics.ctes
        rec_cte_count = metrics.recursive_ctes
        tot_cte_count = cte_count + rec_cte_count
        if tot_cte_count > 0:
            metrics.subqueries = max(0, total_paren_selects - tot_cte_count)
        else:
            metrics.subqueries = total_paren_selects
        metrics.window_functions = self._count_pattern(sql_clean, r'\b[a-zA-Z0-9_.]+\s*\([^)]*\)\s+OVER\s*(\(|\w+)')
        metrics.aggregates = self._count_pattern(sql_clean,
                                              r'\b(COUNT|SUM|AVG|MIN|MAX|STDDEV(_POP|_SAMP)?|VARIANCE(_POP|_SAMP)?|STRING_AGG|ARRAY_AGG|JSON_AGG|JSONB_AGG|LISTAGG|XMLAGG|BOOL_AND|BOOL_OR|BIT_AND|BIT_OR)\s*\(')
        metrics.having_clauses = self._count_pattern(sql_clean, r'\bHAVING\b')
        metrics.group_by = self._count_pattern(sql_clean, r'\bGROUP\s+BY\b')
        metrics.sorts = self._count_pattern(sql_clean, r'\bORDER\s+BY\b')
        metrics.distinct_operations = self._count_pattern(sql_clean, r'\bDISTINCT\b')
        metrics.set_operations = self._count_pattern(sql_clean, r'\b(?:UNION|INTERSECT|EXCEPT)\b')
        metrics.case_expressions = self._count_pattern(sql_clean, r'\bCASE\b')

        advanced_funcs = r'\b(?:JSON_EXTRACT|JSON_VALUE|XML_PATH|REGEXP_REPLACE)\b'
        metrics.advanced_functions = self._count_pattern(sql_clean, advanced_funcs)

        metrics.tables_referenced = self._count_tables(sql_clean)
        metrics.where_conditions = self._count_where_conditions(sql_clean)

        metrics.nested_subquery_depth = self._calculate_nesting_depth(sql_clean)
        metrics.correlated_subqueries = self._count_correlated_subqueries(sql_clean)

        return metrics

    def _normalize_sql(self, sql: str) -> str:
        """Normalize SQL for consistent pattern matching"""
        sql = re.sub(r'--.*$', '', sql, flags=re.MULTILINE)
        sql = re.sub(r'/\*.*?\*/', '', sql, flags=re.DOTALL)
        sql = self._remove_string_literals(sql)
        sql = re.sub(r'\s+', ' ', sql).strip()
        return sql

    def _remove_string_literals(self, sql: str) -> str:
        """Remove string literals to prevent false SELECT detection"""
        result = []
        i = 0
        while i < len(sql):
            char = sql[i]
            if char == "'":
                result.append(' ')
                i += 1
                while i < len(sql):
                    if sql[i] == "'":
                        if i + 1 < len(sql) and sql[i + 1] == "'":
                            i += 2
                            continue
                        else:
                            result.append(' ')
                            i += 1
                            break
                    result.append(' ')
                    i += 1
            elif char == '"':
                result.append(' ')
                i += 1
                while i < len(sql):
                    if sql[i] == '"':
                        if i + 1 < len(sql) and sql[i + 1] == '"':
                            i += 2
                            continue
                        else:
                            result.append(' ')
                            i += 1
                            break
                    result.append(' ')
                    i += 1
            else:
                result.append(char)
                i += 1
        return ''.join(result)

    def _count_pattern(self, sql: str, pattern: str) -> int:
        """Count occurrences of a regex pattern"""
        return len(re.findall(pattern, sql, flags=re.IGNORECASE | re.DOTALL))

    def _count_tables(self, sql: str) -> int:
        """Count unique real tables referenced in the query (excluding CTEs)."""
        sql = re.sub(r'\s+', ' ', sql)
        cte_names = set(re.findall(
            r'([\w"]+)(?:\s*\([^)]*\))?\s+AS\s*\(',
            sql,
            re.IGNORECASE
        ))
        table_pattern = r'\b(?:FROM|JOIN)\s+([a-zA-Z_][\w."$]*)'
        tables = set(re.findall(table_pattern, sql, re.IGNORECASE))
        real_tables = tables - cte_names
        return len(real_tables)

    def _count_where_conditions(self, sql_clean: str) -> int:
        """Count WHERE clause conditions across all contexts"""
        total_conditions = 0
        where_positions = []
        i = 0
        while i <= len(sql_clean) - 5:
            if sql_clean[i:i + 5].upper() == 'WHERE':
                if (i == 0 or not sql_clean[i - 1].isalnum()) and \
                        (i + 5 >= len(sql_clean) or not sql_clean[i + 5].isalnum()):
                    where_positions.append(i + 5)
            i += 1
        for start_pos in where_positions:
            where_clause = self._extract_where_clause_scope(sql_clean, start_pos)
            if where_clause.strip():
                conditions = self._count_conditions_in_clause(where_clause)
                total_conditions += conditions
        return total_conditions

    def _extract_where_clause_scope(self, sql: str, start_pos: int) -> str:
        """Extract the scope of a WHERE clause, handling nested structures"""
        paren_depth = 0
        i = start_pos
        clause_end = len(sql)
        terminating_keywords = ['GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT',
                               'UNION', 'INTERSECT', 'EXCEPT', 'WINDOW']
        while i < len(sql):
            char = sql[i]
            if char == '(':
                paren_depth += 1
            elif char == ')':
                paren_depth -= 1
                if paren_depth < 0:
                    clause_end = i
                    break
            if paren_depth == 0:
                for keyword in terminating_keywords:
                    if (i <= len(sql) - len(keyword) and
                            sql[i:i + len(keyword)].upper() == keyword and
                            (i + len(keyword) >= len(sql) or not sql[i + len(keyword)].isalnum())):
                        clause_end = i
                        break
                if clause_end < len(sql):
                    break
            i += 1
        return sql[start_pos:clause_end]

    def _count_conditions_in_clause(self, where_clause: str) -> int:
        """Count logical conditions in a WHERE clause"""
        if not where_clause.strip():
            return 0
        and_count = 0
        or_count = 0
        i = 0
        while i < len(where_clause):
            if (i <= len(where_clause) - 3 and
                    where_clause[i:i + 3].upper() == 'AND' and
                    (i == 0 or not where_clause[i - 1].isalnum()) and
                    (i + 3 >= len(where_clause) or not where_clause[i + 3].isalnum())):
                and_count += 1
                i += 3
                continue
            if (i <= len(where_clause) - 2 and
                    where_clause[i:i + 2].upper() == 'OR' and
                    (i == 0 or not where_clause[i - 1].isalnum()) and
                    (i + 2 >= len(where_clause) or not where_clause[i + 2].isalnum())):
                or_count += 1
                i += 2
                continue
            i += 1
        return 1 + and_count + or_count

    def _calculate_nesting_depth(self, sql_clean: str) -> int:
        """Calculate maximum subquery nesting depth"""
        max_depth = 0
        current_depth = 0
        i = 0
        while i < len(sql_clean):
            if sql_clean[i] == '(':
                j = i + 1
                while j < len(sql_clean) and sql_clean[j] == ' ':
                    j += 1
                if (j <= len(sql_clean) - 6 and
                        sql_clean[j:j + 6].upper() == 'SELECT' and
                        (j + 6 >= len(sql_clean) or sql_clean[j + 6] in ' \t\n')):
                    current_depth += 1
                    max_depth = max(max_depth, current_depth)
            elif sql_clean[i] == ')':
                current_depth = max(0, current_depth - 1)
            i += 1
        return max_depth

    def _count_correlated_subqueries(self, sql: str) -> int:
        """Count actual correlated subqueries by detecting outer table references"""
        correlated_count = 0
        subqueries = self._find_subqueries_with_context(sql)
        for subquery_info in subqueries:
            if self._is_correlated_subquery(subquery_info['subquery'], subquery_info['outer_context']):
                correlated_count += 1
        return correlated_count

    def _find_subqueries_with_context(self, sql: str) -> list:
        """Find subqueries and extract their outer query context for correlation analysis"""
        subqueries = []
        i = 0
        while i < len(sql):
            if sql[i] == '(':
                j = i + 1
                while j < len(sql) and sql[j] == ' ':
                    j += 1
                if (j <= len(sql) - 6 and
                        sql[j:j + 6].upper() == 'SELECT'):
                    subquery_start = i + 1
                    subquery_end = self._find_matching_paren(sql, i)
                    if subquery_end > subquery_start:
                        subquery = sql[subquery_start:subquery_end]
                        outer_context = self._extract_outer_context(sql, i)
                        subqueries.append({
                            'subquery': subquery,
                            'outer_context': outer_context,
                            'position': i
                        })
                    i = subquery_end
                else:
                    i += 1
            else:
                i += 1
        return subqueries

    def _find_matching_paren(self, sql: str, start_pos: int) -> int:
        """Find the matching closing parenthesis"""
        paren_count = 1
        i = start_pos + 1
        while i < len(sql) and paren_count > 0:
            if sql[i] == '(':
                paren_count += 1
            elif sql[i] == ')':
                paren_count -= 1
            i += 1
        return i - 1 if paren_count == 0 else len(sql)

    def _extract_outer_context(self, sql: str, subquery_pos: int) -> set:
        """Extract table names and aliases available to the subquery from outer scope"""
        outer_sql = sql[:subquery_pos]
        outer_tables = set()
        from_matches = re.finditer(r'\bFROM\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?', outer_sql, re.IGNORECASE)
        for match in from_matches:
            table_name = match.group(1)
            alias = match.group(2) if match.group(2) else table_name
            outer_tables.add(alias.lower())
        join_matches = re.finditer(r'\bJOIN\s+(\w+)(?:\s+(?:AS\s+)?(\w+))?', outer_sql, re.IGNORECASE)
        for match in join_matches:
            table_name = match.group(1)
            alias = match.group(2) if match.group(2) else table_name
            outer_tables.add(alias.lower())
        return outer_tables

    def _is_correlated_subquery(self, subquery: str, outer_context: set) -> bool:
        """Determine if a subquery is correlated by checking for outer table references"""
        if not outer_context:
            return False
        table_column_pattern = r'\b(\w+)\.(\w+)\b'
        references = re.findall(table_column_pattern, subquery, re.IGNORECASE)
        for table_ref, column_ref in references:
            if table_ref.lower() in outer_context:
                return True
        return False

    def parse_explain_plan(self, explain_output: Union[str, dict]) -> dict:
        """
        Parse EXPLAIN output from different database systems
        Supports PostgreSQL, MySQL, and generic formats
        """
        if isinstance(explain_output, dict):
            return self._parse_json_plan(explain_output)
        if isinstance(explain_output, str):
            if explain_output.strip().startswith('{') or explain_output.strip().startswith('['):
                try:
                    json_plan = json.loads(explain_output)
                    return self._parse_json_plan(json_plan)
                except json.JSONDecodeError:
                    pass
            return self._parse_text_plan(explain_output)
        return {}

    def _parse_json_plan(self, json_plan: Union[dict, list]) -> dict:
        """Parse JSON format execution plan (PostgreSQL EXPLAIN (FORMAT JSON))"""
        try:
            if isinstance(json_plan, list) and len(json_plan) > 0:
                json_plan = json_plan[0]
            if 'Plan' in json_plan:
                plan = json_plan['Plan']
                return {
                    'total_cost': plan.get('Total Cost', 0),
                    'startup_cost': plan.get('Startup Cost', 0),
                    'Plan Rows': plan.get('Plan Rows', 0),
                    'Plan Width': plan.get('Plan Width', 0),
                    'Node Type': plan.get('Node Type', ''),
                    'execution_timing': json_plan.get('Execution Time', 0),
                    'planning_time': json_plan.get('Planning Time', 0),
                    'expensive_operations': self._extract_expensive_operations(plan),
                    'Plan': plan  # Include full plan for performance scorer
                }
            else:
                return {
                    'total_cost': json_plan.get('Total Cost', 0),
                    'startup_cost': json_plan.get('Startup Cost', 0),
                    'Plan Rows': json_plan.get('Plan Rows', json_plan.get('rows', 0)),
                    'Node Type': json_plan.get('Node Type', json_plan.get('operation', '')),
                    'expensive_operations': self._extract_expensive_operations(json_plan),
                    'Plan': json_plan  # Include full plan for performance scorer
                }
        except Exception as e:
            print(f"Error parsing JSON plan: {e}")
            return {}

    def _parse_text_plan(self, text_plan: str) -> dict:
        """Parse text format execution plan"""
        plan_data = {
            'Total Cost': 0,
            'Startup Cost': 0,
            'Plan Rows': 0,
            'expensive_operations': [],
            'execution_time': 0,
            'planning_time': 0
        }
        lines = text_plan.split('\n')
        for line in lines:
            line = line.strip()
            if 'cost=' in line:
                cost_match = re.search(r'cost=([0-9.]+)\.\.([0-9.]+)', line)
                if cost_match:
                    plan_data['Startup Cost'] = float(cost_match.group(1))
                    plan_data['Total Cost'] = float(cost_match.group(2))
                rows_match = re.search(r'rows=([0-9]+)', line)
                if rows_match:
                    plan_data['Plan Rows'] = int(rows_match.group(1))
            elif 'Execution Time' in line:
                time_match = re.search(r'Execution Time: ([\d.]+)', line)
                if time_match:
                    plan_data['execution_time'] = float(time_match.group(1))
            elif 'Planning Time' in line:
                time_match = re.search(r'Planning Time: ([\d.]+)', line)
                if time_match:
                    plan_data['planning_time'] = float(time_match.group(1))
            expensive_ops = ['Seq Scan', 'Hash Join', 'Nested Loop', 'Sort', 'Aggregate']
            for op in expensive_ops:
                if op.lower() in line.lower():
                    plan_data['expensive_operations'].append(op)
        return plan_data

    def _extract_expensive_operations(self, plan_node: dict) -> List[str]:
        """Extract expensive operations from execution plan"""
        expensive_ops = []
        node_type = plan_node.get('Node Type', '')
        expensive_types = [
            'Seq Scan', 'Hash Join', 'Nested Loop', 'Sort', 'Aggregate',
            'HashAggregate', 'GroupAggregate', 'WindowAgg'
        ]
        if any(op in node_type for op in expensive_types):
            expensive_ops.append(node_type)
        if 'Plans' in plan_node:
            for child_plan in plan_node['Plans']:
                expensive_ops.extend(self._extract_expensive_operations(child_plan))
        return expensive_ops

    def score_complexity(self, metrics: ComplexityMetrics, plan: dict) -> dict:
        """Calculate refined complexity score with execution plan analysis"""
        base_score = 0
        score_breakdown = {}
        for feature_name, weight in self.weights.items():
            if hasattr(metrics, feature_name):
                count = getattr(metrics, feature_name)
                feature_score = weight if feature_name in ["ctes", "recursive_ctes"] and count > 0 else count * weight
                score_breakdown[feature_name] = feature_score
                base_score += feature_score

        complexity_multiplier = 1.0
        if metrics.joins > 3 and metrics.subqueries > 1:
            complexity_multiplier *= 1.3
            score_breakdown["multi_complex_bonus"] = int(base_score * 0.3)
        if metrics.aggregates > 0 and metrics.sorts > 0:
            complexity_multiplier *= 1.2
            score_breakdown["agg_sort_bonus"] = int(base_score * 0.2)
        if metrics.recursive_ctes > 0:
            complexity_multiplier *= 1.5
            score_breakdown["recursive_cte_multiplier"] = int(base_score * 0.5)
        if metrics.nested_subquery_depth > 3:
            nesting_multiplier = 1 + 0.2 * (metrics.nested_subquery_depth - 3)
            complexity_multiplier *= nesting_multiplier
            score_breakdown["deep_nesting_penalty"] = int(base_score * (nesting_multiplier - 1))

        base_score = int(base_score * complexity_multiplier)

        # if plan:
        #     plan_score = self._calculate_plan_score(plan)
        #     score_breakdown.update(plan_score['breakdown'])
        #     exp_operations = plan_score.get('expensive_ops_used', [])
        #     base_score += plan_score['total']
        raw_score = base_score
        if base_score > 200:
            base_score = 200 + 50 * math.log10((base_score - 200) / 50 + 1)
        final_score = min(300, int(base_score))
        complexity_level = self._get_complexity_level(final_score)
        recommendations = self._generate_recommendations(metrics, plan, final_score)

        return {
            "score": final_score,
            "level": complexity_level.value,
            "breakdown": score_breakdown,
            "raw_score": int(raw_score),
            "recommendations": recommendations,
            # "expensive_operations": exp_operations
        }

    def _calculate_plan_score(self, plan: dict) -> dict:
        """Calculate score contribution from execution plan"""
        plan_breakdown = {}
        exp_op_used = {}
        total_plan_score = 0
        total_cost = plan.get("total_cost", 0.0)
        startup_cost = plan.get("startup_cost", 0.0)

        if total_cost > 0:
            cost_factor = self._calculate_cost_factor(plan)
            cost_score = min(30, 8 * math.log10(total_cost + 1) * cost_factor)
            plan_breakdown["execution_cost"] = int(cost_score)
            total_plan_score += int(cost_score)

        if startup_cost > 0 and total_cost > 0 and startup_cost > total_cost * 0.1:
            startup_penalty = min(10, (startup_cost / total_cost) * 20)
            plan_breakdown["startup_penalty"] = int(startup_penalty)
            total_plan_score += int(startup_penalty)

        plan_rows = plan.get("Plan Rows", 0)
        if plan_rows > 10000:
            row_penalty = min(15, math.log10(plan_rows / 1000) * 5)
            plan_breakdown["large_dataset_penalty"] = int(row_penalty)
            total_plan_score += int(row_penalty)

        expensive_ops = plan.get("expensive_operations", [])
        if expensive_ops:
            unique_ops = list(dict.fromkeys(str(op) for op in expensive_ops))
            node_types = [str(op) if not isinstance(op, dict) else op.get("node_type", "Unknown") for op in expensive_ops]
            ops_penalty = min(20, len(set(node_types)) * 4)
            plan_breakdown["expensive_ops_penalty"] = ops_penalty
            exp_op_used["expensive_ops"] = unique_ops
            total_plan_score += ops_penalty

        return {"total": total_plan_score, "breakdown": plan_breakdown, "expensive_ops_used": exp_op_used.get("expensive_ops", [])}

    def _calculate_cost_factor(self, plan: dict) -> float:
        """Calculate cost adjustment factor from execution plan"""
        total_cost = plan.get("Total Cost", 0)
        if total_cost <= 1:
            return 1.0
        elif total_cost <= 10:
            return 1.1
        elif total_cost <= 100:
            return 1.3
        elif total_cost <= 1000:
            return 1.5
        else:
            return min(2.0, 1.5 + 0.1 * math.log10(total_cost / 1000))

    def _get_complexity_level(self, score: int) -> ComplexityLevel:
        """Determine complexity level based on score"""
        for level in reversed(list(ComplexityLevel)):
            if score >= self.thresholds[level]:
                return level
        return ComplexityLevel.TRIVIAL

    def _generate_recommendations(self, metrics: ComplexityMetrics, plan: dict, score: int) -> List[str]:
        """Generate comprehensive optimization recommendations"""
        recommendations = []
        if metrics.joins > 5:
            recommendations.append("Query has many joins → consider breaking into smaller queries or using CTEs")
        if metrics.subqueries > 3:
            recommendations.append("Multiple subqueries detected → consider JOINs or CTEs instead")
        if metrics.nested_subquery_depth > 3:
            recommendations.append("Deep subquery nesting detected → refactor into CTEs for readability")
        if metrics.correlated_subqueries > 2:
            recommendations.append("Multiple correlated subqueries → consider rewriting with EXISTS/JOINS")
        if metrics.recursive_ctes > 0:
            recommendations.append("Recursive CTEs → ensure proper termination and indexes on recursive columns")
        if metrics.window_functions > 3:
            recommendations.append("Multiple window functions → ensure PARTITION BY columns are indexed")
        if metrics.aggregates > 0 and metrics.sorts > 0:
            recommendations.append("Aggregation with sorting  → ensure proper indexing on GROUP BY and ORDER BY columns")
        if metrics.case_expressions > 5:
            recommendations.append("Multiple CASE expressions  → consider lookup tables or simplified logic")

        if plan:
            expensive_ops = plan.get("expensive_operations", [])
            if "Seq Scan" in expensive_ops:
                recommendations.append("Sequential scans detected → add indexes on filter/join columns")
            if "Nested Loop" in expensive_ops and plan.get("Plan Rows", 0) > 1000:
                recommendations.append("Nested loops on large datasets  → consider hash joins or better indexing")
            if plan.get("Total Cost", 0) > 1000:
                recommendations.append("High execution cost detected  → If query is used frequently, consider caching results at the application level or using PostgreSQL query caching strategies")

        if score > 150 and score < 200:
            recommendations.append("Very complex query  → consider breaking into smaller, manageable parts")
        if score > 200:
            recommendations.append("Extremely complex query  → strongly recommend decomposition and performance testing")

        return recommendations

    def analyze_query(
            self,
            sql: str,
            explain_output: Optional[Union[str, dict]] = None,
            relation_info: Optional[list] = None,
            config: Optional[dict] = None
    ) -> dict:
        """Complete query analysis with optional execution plan and relation metadata"""
        metrics = self.extract_sql_features(sql)
        plan = {}

        if explain_output:
            plan = self.parse_explain_plan(explain_output)
            # Use PlanPerformanceAnalyzer for performance scoring
            if 'Plan' in plan or ('execution_timing' in plan and 'planning_time' in plan):
                performance_analyzer = PlanPerformanceAnalyzer(plan, config)
                print(f"config: {config}")
                performance_scores = performance_analyzer.analyze()
                # pg_conf  = performance_analyzer.pg_conf()
            else:
                performance_scores = {}
        else:
            performance_scores = {}

        complexity_result = self.score_complexity(metrics, plan)

        # Generate enhanced summary
        summary = self._generate_analysis_summary(metrics, complexity_result, plan)

        recommendations = []
        if relation_info:
            for rel in relation_info:
                relname = rel.get("relname")
                reltype = rel.get("reltype")
                indexes = rel.get("indexes", [])
                constraints = rel.get("constraints", [])
                live_tup = rel.get("live_tup", 0)
                dead_tup = rel.get("dead_tup", 0)
                total_size = rel.get("total_size", "0")
                table_size = rel.get("table_size", "0")
                indexes_size = rel.get("indexes_size", "0")

                if reltype == "table":
                    if dead_tup > 0.3 * live_tup and live_tup > 0:
                        recommendations.append(f"Table `{relname}` has high dead tuples ({dead_tup}) → schedule VACUUM/ANALYZE")
                    if "GB" in total_size:
                        recommendations.append(f"Table `{relname}` is large ({total_size}) → consider partitioning or archiving old data")
                    if indexes_size == total_size and indexes != "[]":
                        recommendations.append(f"Table `{relname}` has indexes nearly as large as the table itself → drop unused or redundant indexes")
                    if not constraints or not any("p" in c for c in constraints):
                        recommendations.append(f"Table `{relname}` has no primary key → add a PK for better join performance and data integrity")
                elif reltype == "view":
                    recommendations.append(f"View `{relname}` detected → consider converting to a materialized view if reused in heavy queries")
                    recommendations.append(f"Optimize underlying tables/joins of view `{relname}` for faster evaluation")
                elif reltype == "materialized view":
                    recommendations.append(f"Materialized view `{relname}` detected → ensure REFRESH strategy is efficient (FAST REFRESH or periodic refresh)")
                    recommendations.append(f"Consider indexing key columns of materialized view `{relname}` to speed up lookups")

        if recommendations:
            if "recommendations" not in complexity_result:
                complexity_result["recommendations"] = []
            complexity_result["recommendations"].extend(recommendations)

        return {
            "sql_features": metrics.__dict__,
            "execution_plan": plan,
            "complexity": complexity_result,
            "performance": performance_scores,
            "summary": summary,
            "metrics_summary": self._generate_metrics_summary(metrics),
            "relation_info": relation_info or [],
        }

    def _generate_analysis_summary(self, metrics: ComplexityMetrics, complexity_result: dict, plan: dict) -> str:
        """Generate comprehensive analysis summary"""
        level = complexity_result['level']
        score = complexity_result['score']
        key_features = []
        if metrics.joins > 0:
            key_features.append(f"{metrics.joins} joins")
        if metrics.subqueries > 0:
            key_features.append(f"{metrics.subqueries} subqueries")
        if metrics.ctes > 0:
            key_features.append(f"{metrics.ctes} CTEs")
        if metrics.window_functions > 0:
            key_features.append(f"{metrics.window_functions} window functions")
        if metrics.recursive_ctes > 0:
            key_features.append(f"{metrics.recursive_ctes} recursive CTEs")

        features_text = ", ".join(key_features) if key_features else "basic SELECT"
        exec_context = f" (estimated cost: {plan.get('total_cost', 0):.2f})" if plan and plan.get("total_cost", 0) > 0 else ""
        return f"{level} complexity query (score: {score}) with {features_text}{exec_context}"

    def _generate_metrics_summary(self, metrics: ComplexityMetrics) -> dict:
        """Generate a summary of key metrics"""
        return {
            "structural_complexity": {
                "joins": metrics.joins,
                "subqueries": metrics.subqueries,
                "nesting_depth": metrics.nested_subquery_depth,
                "tables_referenced": metrics.tables_referenced,
                "set_operations": metrics.set_operations
            },
            "advanced_features": {
                "ctes": metrics.ctes,
                "recursive_ctes": metrics.recursive_ctes,
                "window_functions": metrics.window_functions,
                "advanced_functions": metrics.advanced_functions,
                "correlated_subqueries": metrics.correlated_subqueries
            },
            "logical_complexity": {
                "where_conditions": metrics.where_conditions,
                "case_expressions": metrics.case_expressions,
                "aggregates": metrics.aggregates,
                "having_clauses": metrics.having_clauses,
                "group_by": metrics.group_by,
                "sorts": metrics.sorts,
                "distinct_operations": metrics.distinct_operations
            }
        }

# Example usage
def main():
    analyzer = SQLComplexityAnalyzer()

    # Test SQL query
    test_sql = """
    WITH RECURSIVE employee_hierarchy AS (
        SELECT id, name, manager_id, 1 as level
        FROM employees
        WHERE manager_id IS NULL
        UNION ALL
        SELECT e.id, e.name, e.manager_id, eh.level + 1
        FROM employees e
        INNER JOIN employee_hierarchy eh ON e.manager_id = eh.id
    )
    SELECT * FROM employee_hierarchy
    WHERE level <= 5
    ORDER BY level, name;
    """

    # Sample execution plan
    sample_plan = {
        "Plan": {
            "Node Type": "Sort",
            "Total Cost": 2847.50,
            "Startup Cost": 2834.23,
            "Plan Rows": 1000,
            "Plan Width": 244,
            "Actual Startup Time": 10.23,
            "Actual Total Time": 15.67,
            "Actual Rows": 900,
            "Actual Loops": 1,
            "Plans": [
                {
                    "Node Type": "Hash Join",
                    "Total Cost": 2834.23,
                    "Startup Cost": 834.23,
                    "Plan Rows": 1000,
                    "Actual Startup Time": 5.12,
                    "Actual Total Time": 10.45,
                    "Actual Rows": 900,
                    "Shared Hit Blocks": 500,
                    "Shared Read Blocks": 50,
                    "Workers Planned": 2,
                    "Workers Launched": 2
                }
            ]
        },
        "Execution Time": 15.67,
        "Planning Time": 1.23
    }

    # Analyze with execution plan
    result = analyzer.analyze_query(test_sql, sample_plan)
    print("=== Analysis Result ===")
    print(f"Summary: {result['summary']}")
    print(f"Complexity: {result['complexity']}")
    print(f"Performance: {result['performance']}")
    print(f"Recommendations: {result['complexity']['recommendations']}")

if __name__ == "__main__":
    main()