"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ReactECharts from "echarts-for-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
// import { Work_Sans } from "next/font/google";

// Define the shape of the result object based on your API response
interface RelationInfo {
  relname: string;
  reltype: string;
  indexes?: string[];
  constraints?: string[];
  live_tup: number;
  dead_tup: number;
  total_size: string;
  table_size?: string;
  indexes_size?: string;
}

interface MetricsSummary {
  structural_complexity: Record<string, number>;
  advanced_features: Record<string, number>;
  logical_complexity: Record<string, number>;
}

interface Scores {
  execution_time?: number;
  execution_time_score?: number;
  startup_score?: number;
  row_efficiency_score?: number;
  io_score?: number;
  // parallel_score?: number;
  planning_score?: number;
  overall_score?: number;
  grade?: string;
}

interface StartupMetrics {
  total_startup_time?: number;
  total_exec_time?: number;
  max_startup?: number;
  max_total?: number;
  max_node?: string;
  lag_node?: string;
  root_total_time?: number;
}

interface RowMetrics {
  total_tuples_processed?: number;
  work_amplification_percent?: number;
}

interface CostMetrics {
  total_cost?: number;
  startup_cost?: number;
  plan_rows?: number;
  actual_rows?: number;
  row_misestimation_percent?: number;
}

interface IoMetrics {
  shared_hit_blocks?: number;
  shared_read_blocks?: number;
  shared_dirtied_blocks?: number;
  shared_written_blocks?: number;
  local_hit_blocks?: number;
  local_read_blocks?: number;
  local_dirtied_blocks?: number;
  local_written_blocks?: number;
  temp_read_blocks?: number;
  temp_written_blocks?: number;
}

interface EntryPoints {
  node_type?: string;
  workers_planned?: number;
  workers_launched?: number;
}

interface ParallelAwareOPs {
  node_type?: string;
}

interface WorkerExecutedOPs {
  node_type?: string;
  worker_count?: number;
  worker_stats?: Record<string, any>;
}


interface ParallelMetrics {
  entry_points?: EntryPoints;
  parallel_aware_ops?: ParallelAwareOPs[];
  worker_executed_ops?: WorkerExecutedOPs[];
}

interface ComplexityMetrics {
  distinct_node_types?: number;
}

interface AutovacuumNaptime {
  context?: string;
  unit?: string;
  value?: number;
}

interface CheckpointTimeout {
  context?: string;
  unit?: string;
  value?: number;
}

interface EffectiveCache {
  context?: string;
  unit?: string;
  value?: number;
}

interface MaintenanceWork {
  context?: string;
  unit?: string;
  value?: number;
}

interface MaxParallel {
  context?: string;
  unit?: string;
  value?: number;
}

interface SharedBuffer {
  context?: string;
  unit?: string;
  value?: number;
}

interface WalBuffer {
  context?: string;
  unit?: string;
  value?: number;
}

interface WorkMem {
  context?: string;
  unit?: string;
  value?: number;
}


interface PgConf {
  autovacuum_naptime?: AutovacuumNaptime;
  checkpoint_timeout?: CheckpointTimeout;
  effective_cache_size?: EffectiveCache;
  maintenance_work_mem?: MaintenanceWork;
  max_parallel_workers?: MaxParallel;
  shared_buffers?: SharedBuffer;
  wal_buffers?: WalBuffer;
  work_mem?: WorkMem;
}

interface ParallelMetricsBreakdown {
  workers_planned?: number;
  workers_launched?: number;
  parallel_operations?: number;
}

interface PerformanceMetrics {
  startup_metrics?: StartupMetrics;
  row_metrics?: RowMetrics;
  cost_metrics?: CostMetrics;
  io_metrics?: IoMetrics;
  parallel_metrics?: ParallelMetrics;
  parallel_metrics_breakdown?: ParallelMetricsBreakdown;
  complexity_metrics?: ComplexityMetrics;
  scores?: Scores;
  analyse_plan?: Nodes;
  config?: PgConf;
}

interface Node {
  id?: number;
  parent_id?: number | null;
  children?: Node[];
  node_type?: string;
  actual_startup_time?: number;
  actual_total_time?: number;
  percent_of_total_time?: number;
  row_prediction_accuracy?: number;
  actual_rows?: number;
  plan_rows?: number;
  parent?: string;
  startup_cost?: number;
  total_cost?: number;
  workers_planned?: number;
  workers_launched?: number;
  shared_hit_blocks?: number;
  shared_read_blocks?: number;
  shared_dirtied_blocks?: number;
  shared_written_blocks?: number;
  local_hit_blocks?: number;
  local_read_blocks?: number;
  local_dirtied_blocks?: number;
  local_written_blocks?: number;
  temp_read_blocks?: number;
  temp_written_blocks?: number;
  filter?: string;
  rows_removed_by_filter?: number;
  parallel_aware?: boolean;
  async_capable?: boolean;
  relation_name?: string;
  sort_method?: string;
  sort_space_used?: number;
  sort_space_type?: string;
  alias?: string;
  parent_relationship?: string;
}

interface Nodes {
  nodes?: Node[];
  root_total_time?: number;
  root_total_cost?: number;
}

interface ExecutionPlan {
  startup_cost?: number;
  total_cost?: number;
  execution_timing?: number;
  planning_time?: number;
}

interface ComplexityResult {
  score?: number;
  level?: string;
  breakdown?: Record<string, number>;
  raw_score?: number;
  recommendations?: string[];
  expensive_operations?: string[];
}

interface AnalysisResult {
  sql_features?: Record<string, any>;
  execution_plan?: ExecutionPlan;
  complexity?: ComplexityResult;
  summary?: string;
  metrics_summary?: MetricsSummary;
  relation_info?: RelationInfo[];
  performance?: PerformanceMetrics;
}


interface OptimizedResult {
  optimized_query: string;
}



interface AiRecommendEngine {
  recommendations: string[];
}

export default function Home() {
  const [connection, setConnection] = useState({
    host: "localhost",
    port: 5432,
    database: "gig",
    user: "odoo15",
    password: "cool",
  });
  const [openRouterApiKey, setOpenRouterApiKey] = useState(""); // New state for API key
  const [openRouterModel, setOpenRouterModel] = useState(""); // New state for model
  const [connected, setConnected] = useState(false);
  const [sql, setSql] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [OptimizedResult, setOptimizedResult] = useState<OptimizedResult | null>(null);
  const [AiRecommendEngine, setRecommend] = useState<AiRecommendEngine | null>(null);
  const [activeTab, setActiveTab] = useState("analysis");
  const [loading, setLoading] = useState(false);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  async function connectDB() {
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(connection),
      });
      const data = await res.json();
      if (res.ok) {
        setConnected(true);
        alert("✅ Connected: " + data.version);
      } else {
        alert("❌ " + data.detail);
      }
    } finally {
      setLoading(false);
    }
  }

  async function callAPI(endpoint: string, tab: string) {
    if (!connected) {
      alert("Please connect to the database first.");
      return;
    }
    setLoading(true);
    setActiveTab(tab);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql_query: sql ,
          openrouter_api_key: openRouterApiKey || undefined,
          openrouter_model: openRouterModel || undefined,
        }),
      });
      const data = await res.json();
      console.log("API Response:", data);
      if (tab === "analysis") {
        setResult(data);
      } else if (tab === "optimize") {
        setOptimizedResult(data);
      } else if (tab === "recommend") {
        setRecommend(data);
      }
    } finally {
      setLoading(false);
    }
  }




  function calculate_query_score(
    costMetrics: CostMetrics,
    rowMetrics: RowMetrics,
    ioMetrics: IoMetrics,
    parallel_metrics: ParallelMetrics,
    heaviestNode: Node,
    heavyStartupNode: Node,
    totalQueryTime: number
  ) {
    const score_breakdown: Record<string, number> = {};
  
    // 1. Planner Accuracy (0–10)
    const misestimation = Math.abs(costMetrics.row_misestimation_percent ?? 0);
    let planner_score = 0;
    if (misestimation <= 10) planner_score = 10;
    else if (misestimation <= 50) planner_score = 6;
    else if (misestimation <= 200) planner_score = 3;
    else planner_score = 0;
    score_breakdown["Planner Accuracy"] = planner_score;
  
    // 2. Execution Efficiency (0–10)
    const work_amp = rowMetrics.work_amplification_percent ?? 0;
    let exec_score = 0;
    if (work_amp <= 20) exec_score = 10;
    else if (work_amp <= 100) exec_score = 6;
    else if (work_amp <= 500) exec_score = 2;
    else exec_score = 0;
    score_breakdown["Execution Efficiency"] = exec_score;
  
    // 3. I/O Performance (0–10)
    const hits = ioMetrics.shared_hit_blocks ?? 0;
    const reads = ioMetrics.shared_read_blocks ?? 0;
    const total_io = hits + reads;
    let io_score = 0;
  
    if (total_io > 0) {
      const hit_ratio = (hits / total_io) * 100;
      if (hit_ratio >= 95) io_score = 10;
      else if (hit_ratio >= 80) io_score = 7;
      else if (hit_ratio >= 50) io_score = 4;
      else io_score = 0;
    }
  
    const temp_reads = ioMetrics.temp_read_blocks ?? 0;
    const temp_writes = ioMetrics.temp_written_blocks ?? 0;
    if (temp_reads + temp_writes > 0) io_score = Math.max(0, io_score - 3);
  
    score_breakdown["I/O Performance"] = io_score;
  
    // 4. Node Bottlenecks (0–10)
    let bottleneck_score = 10;
    if (heaviestNode && totalQueryTime > 0) {
      const contribution = ((heaviestNode.actual_total_time ?? 0) / totalQueryTime) * 100;
      if (contribution > 80) {bottleneck_score = 0; console.log("Bottleneck Contribution:", contribution);}
      else if (contribution > 50) bottleneck_score = 5;
      else bottleneck_score = 10;
    }
    score_breakdown["Node Bottlenecks"] = bottleneck_score;
  
    // 5. Parallelism Utilization (0–10)
    const workers_planned = result?.performance?.parallel_metrics_breakdown?.workers_planned ?? 0;
    const workers_launched = result?.performance?.parallel_metrics_breakdown?.workers_launched ?? 0;
    const parallel_ops = result?.performance?.parallel_metrics_breakdown?.parallel_operations ?? 0;
  
    let parallel_score = 0;
    if (workers_planned > 0) {
      if (workers_planned === workers_launched && parallel_ops > 0) parallel_score = 10;
      else if (workers_launched > 0) parallel_score = 7;
      else parallel_score = 4;
    } else {
      if (totalQueryTime > 1000) parallel_score = 4; // penalize
      else parallel_score = 7;
    }
    score_breakdown["Parallelism"] = parallel_score;
  
    // Final Score (0–50)
    const final_score = Object.values(score_breakdown).reduce((sum, score) => sum + score, 0);
    score_breakdown["Final Score"] = final_score;
  
    return score_breakdown;
  }
  

  const renderAnalysis = () => {
    if (!result || loading) {
      return (
        <div className="bg-gray-50 p-8 rounded-xl shadow-lg border border-gray-200 text-center">
          <p className="text-gray-400 italic">No Analysis available</p>
        </div>
      );
    }

    
  
    // Extract nested complexity results
    const complexity = result.complexity || {};
    const rawScore = complexity.raw_score || 0;
    const score = (complexity.score || rawScore) ;
    const recommendations = complexity.recommendations || [];
    const breakdown = complexity.breakdown || {};
    const expensiveOperations = complexity.expensive_operations || [];
  
    // Extract execution plan details
    const executionPlan = result.execution_plan || {};
    const startupCost = executionPlan.startup_cost || 0;
    const totalCost = executionPlan.total_cost || 0;
    const executionTime = executionPlan.execution_timing || 0;
    const planningTime = executionPlan.planning_time || 0;
  
    // Extract performance metrics
    const startupMetrics = result.performance?.startup_metrics || {};
    const rowMetrics = result.performance?.row_metrics || {};
    const costMetrics = result.performance?.cost_metrics || {};
    const ioMetrics = result.performance?.io_metrics || {};
    const parallelMetrics = result.performance?.parallel_metrics || {};
    const scores = result.performance?.scores || {};
    const analyse_plan = result.performance?.analyse_plan || { nodes: [] };
  

    // Other fields from root level
    const metricsSummary = result.metrics_summary || {
      structural_complexity: {},
      advanced_features: {},
      logical_complexity: {},
    };
    const relationInfo = result.relation_info || [];
    const summary = result.summary || "No summary available";
  
    // Complexity Results (detailed metrics from metrics_summary)
    const complexityResults = {
      "Structural Complexity": Object.values(metricsSummary.structural_complexity).reduce(
        (a, b) => a + (Number(b) || 0),
        0
      ),
      "Advanced Features": Object.values(metricsSummary.advanced_features).reduce(
        (a, b) => a + (Number(b) || 0),
        0
      ),
      "Logical Complexity": Object.values(metricsSummary.logical_complexity).reduce(
        (a, b) => a + (Number(b) || 0),
        0
      ),
    };
  
    // Sunburst chart data
    const sunburstData = {
      name: "SQL Features",
      children: Object.entries(metricsSummary.structural_complexity)
        .concat(Object.entries(metricsSummary.advanced_features))
        .concat(Object.entries(metricsSummary.logical_complexity))
        .map(([key, value]) => ({
          name: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
          value: Number(value) || 0,
        }))
        .filter((child) => child.value > 0),
    };
  
    // Pie chart data
    const pieData = [
      { name: "Structural Complexity", value: complexityResults["Structural Complexity"] },
      { name: "Advanced Features", value: complexityResults["Advanced Features"] },
      { name: "Logical Complexity", value: complexityResults["Logical Complexity"] },
    ].filter((item) => item.value > 0);
  
    // Tooltip content for Pie Chart
    type PieTooltipParams = {
      name: keyof typeof descriptions;
      value: number | string;
    };
  
    const descriptions = {
      "Structural Complexity":
        "Includes joins, subqueries, nesting depth, tables referenced, and set operations (e.g., UNION).",
      "Advanced Features":
        "Includes CTEs, recursive CTEs, window functions, advanced functions, and correlated subqueries.",
      "Logical Complexity":
        "Includes where conditions, case expressions, aggregates, having clauses, group by, sorts, and distinct operations.",
    };
  
    const pieTooltipFormatter = (params: PieTooltipParams) => {
      const description = descriptions[params.name] ?? "Category contribution to complexity.";
      return `${params.name}: ${params.value}<br/>${description}`;
    };
  
    const sunburstOption = {
      tooltip: {},
      series: {
        type: "sunburst",
        data: [sunburstData],
        radius: [0, "95%"],
        label: { rotate: "radial", minAngle: 10 },
        emphasis: { focus: "ancestor" },
      },
    };

    const pieOption = {
      tooltip: { trigger: "item", formatter: pieTooltipFormatter },
      series: [
        {
          name: "Complexity Breakdown",
          type: "pie",
          radius: ["40%", "70%"],
          data: pieData,
          itemStyle: {
            borderRadius: 5,
            borderColor: "#fff",
            borderWidth: 2,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: "rgba(0, 0, 0, 0.5)",
            },
          },
        },
      ],
    };

    // Breakdown chart data
    const breakdownData = Object.entries(breakdown).map(([key, value]) => ({
      name: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      value: Number(value) || 0,
    }));


    const breakdownOption = {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
      },
      xAxis: {
        type: "category",
        data: breakdownData.map((item) => item.name),
        axisLabel: { rotate: 45, interval: 0 },
      },
      yAxis: {
        type: "value",
        min: 0,
      },
      series: [
        {
          name: "Score Contribution",
          type: "bar",
          data: breakdownData.map((item) => item.value),
          itemStyle: {
            color: "#5470C6",
          },
          emphasis: {
            itemStyle: {
              color: "#75A1D0",
            },
          },
        },
      ],
      grid: { left: "3%", right: "4%", bottom: "20%", containLabel: true },
    };



    //Begins here: Here whenever there are multiple nodes(plans) tree structure creation and flame-tree graph rendering
  
    const nodes = analyse_plan?.nodes || [];
    
    
    if (nodes.length > 0) {
      // Calculate summary metrics recursively, excluding the root node
      const calculateMetrics = (nodes: Node[]): {
        totalQueryTime: number;
        heavyStartupNode: Node;
        heaviestNode: Node;
        worstNode: Node;
        lowPrediction: number;
      } => {
        let totalQueryTime = analyse_plan.root_total_time || 0;
        let heavyStartupNode: Node | null = null; // Initialize as null to handle empty child nodes
        let heaviestNode: Node | null = null;     // Initialize as null to handle empty child nodes
        let worstNode: Node | null = null;      // Initialize as null to handle empty child nodes
        let lowPrediction = 100 ;
    
        const traverse = (nodes: Node[]) => {
          nodes.forEach((node) => {
            // Skip the root node (where parent_id is null)
            if (node.parent_id !== null) {
              if (!heavyStartupNode || (node.actual_startup_time || 0) > (heavyStartupNode.actual_startup_time || 0)) {
                heavyStartupNode = node;
              }
              if (!heaviestNode || (node.actual_total_time || 0) > (heaviestNode.actual_total_time || 0)) {
                heaviestNode = node;
              }
            }
              const misestimation = node.row_prediction_accuracy ?? 100; // Default to perfect estimate
              if (misestimation < lowPrediction) {
                lowPrediction = misestimation;
                worstNode = node;
              }
            if (node.children && node.children.length > 0) traverse(node.children);
          });
        };
    
        traverse(nodes);
    
        // Fallback to first non-root node if no valid heavy/heaviest node found
        if (!heavyStartupNode && nodes.length > 1) heavyStartupNode = nodes.find(n => n.parent_id !== null) || nodes[0];
        if (!heaviestNode && nodes.length > 1) heaviestNode = nodes.find(n => n.parent_id !== null) || nodes[0];
    
        return {
          totalQueryTime,
          heavyStartupNode: heavyStartupNode || nodes[0], // Default to first node if no match
          heaviestNode: heaviestNode || nodes[0],         // Default to first node if no match
          worstNode: worstNode || nodes[0],               // Default to first node if no match
          lowPrediction
        };
      };
    
     
     
      const { totalQueryTime, heavyStartupNode, heaviestNode, worstNode, lowPrediction } = calculateMetrics(nodes);
     



    // Execution plan  Scoring
    const queryScore = calculate_query_score(costMetrics, rowMetrics, ioMetrics, parallelMetrics, heaviestNode, heavyStartupNode, totalQueryTime);
    const totalScore = queryScore["Final Score"];
    // let complexity_score = 0;
    let grade = "";
    if (totalScore >= 40){
      grade = "A";
      // complexity_score= 25;
    } 
    else if (totalScore >= 30){
      grade = "B";
      // complexity_score = 50;

    } 
    else if (totalScore >= 20) 
    {
      grade = "C";
      // complexity_score = 75;
    }
    else if(totalScore >= 10) {
      grade = "D";
      // complexity_score = 100;
    } 
    else {
      grade = "F"
      // complexity_score = 125;
    };

    // Add complexity_score to breakdownData
    // breakdownData.push({ name: "Complexity Score", value: complexity_score });




      const buildTree = (nodes: Node[]): Node[] => {
        const nodeMap = new Map<number, Node>();
        const roots: Node[] = [];
        nodes.forEach((node) => nodeMap.set(node.id!, { ...node, children: [] }));
        nodes.forEach((node) => {
          if (node.parent_id !== undefined && node.parent_id !== null) {
            const parentNode = nodeMap.get(node.parent_id);
            if (parentNode) parentNode.children!.push(node);
          } else {
            roots.push(node);
          }
        });
        return roots;
      };
      
      const treeRoots = buildTree(nodes);
      const flameTreeData: {id: string | number; name: string; value: number; startupTime: number; totalTime: number; misestimation: number; parent: string | null }[] = [];
      const traverseTree = (node: Node, parentName: string | null = null) => {
        flameTreeData.push({
          id: node.id || "", 
          name: node.node_type || "",
          value: node.percent_of_total_time || 0,
          startupTime: node.actual_startup_time || 0,
          totalTime: node.actual_total_time || 0,
          misestimation: node.row_prediction_accuracy || 0,
          parent: parentName,
        });
        if (node.children && node.children.length > 0) {
          node.children.forEach((child) => traverseTree(child, node.node_type || null));
        }
      };
      treeRoots.forEach((root) => traverseTree(root));
      const sortedData = flameTreeData;
  
      const flameTreeOption = {
        tooltip: {
          trigger: "item",
          formatter: (params: any) => {
            const node = sortedData[params.dataIndex];
            return `
              <strong>${node.name}</strong><br/>
              Percent of Total Time: ${node.value.toFixed(2)}%<br/>
              Startup Time: ${node.startupTime.toFixed(3)} ms<br/>
              Total Time: ${node.totalTime.toFixed(3)} ms<br/>
              Row prediction accuracy: ${node.misestimation.toFixed(4)}%
            `;
          },
        },
        xAxis: {
          type: "value",
          max: 100,
          show: false,
        },
        yAxis: {
          type: "category",
          data: sortedData.map((node) =>  `${node.name} (ID:${node.id}) `),
          axisLabel: { rotate: 0, interval: 0 },
        },
        series: [
          {
            name: "Flame Tree",
            type: "bar",
            data: sortedData.map((node) => node.value),
            itemStyle: {
              color: (params: any) => {
                const colors = ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF", "#FF9F40"];
                return colors[params.dataIndex % colors.length];
              },
            },
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
                shadowColor: "rgba(0, 0, 0, 0.5)",
              },
            },
            barMaxWidth: 20,
          },
        ],
        grid: { left: "10%", right: "10%", bottom: "20%", top: "10%", containLabel: true },
      };

      const NodeTree = ({ node }: { node: Node }) => {
        const handleClick = () => {
          console.log("Node clicked:", node.node_type, node.id);
          setSelectedNode(node);
        };
        const tooltipContent = (
          <div className="max-w-xs text-sm">
            <p><strong>Node Type:</strong> {node.node_type}</p>
            <p><strong>Startup Time:</strong> {node.actual_startup_time?.toFixed(3)} ms</p>
            <p><strong>Total Time:</strong> {node.actual_total_time?.toFixed(3)} ms</p>
            <p><strong>% of Total Time:</strong> {node.percent_of_total_time?.toFixed(2)}%</p>
            <p><strong>Row prediction accuarcy</strong> {node.row_prediction_accuracy?.toFixed(4)}%</p>
          </div>
        );
    
        return (
          <div className="ml-4">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="cursor-help text-blue-600 hover:underline">
                    {node.node_type} (ID: {node.id})
                  </span>
                </TooltipTrigger>
                <TooltipContent>{tooltipContent}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {/* Separate click handler */}
            <span
              className="cursor-pointer text-blue-600 hover:underline"
              onClick={handleClick}
              style={{ display: 'inline-block', marginLeft: '0.5rem' }} // Ensure it's clickable
            >
              [View Details]
            </span>
            {node.children && node.children.length > 0 && (
              <div className="pl-4 border-l-2 border-gray-300">
                {node.children.map((child: Node, index: number) => (
                  <NodeTree key={index} node={child} />
                ))}
              </div>
            )}
          </div>
        );
      };

        // Recommendation logic
      const getRecommendations = (node: Node): string[] => {
        const recommendations: string[] = [];

        // I/O Recommendations
        const totalBlocks = (node.shared_hit_blocks || 0) + (node.shared_read_blocks || 0) +
          (node.shared_dirtied_blocks || 0) + (node.shared_written_blocks || 0) +
          (node.local_hit_blocks || 0) + (node.local_read_blocks || 0) +
          (node.local_dirtied_blocks || 0) + (node.local_written_blocks || 0) +
          (node.temp_read_blocks || 0) + (node.temp_written_blocks || 0);
        if (totalBlocks > 100) {
          recommendations.push("Consider adding indexes to reduce I/O operations. High block usage detected.");
        }
        if ((node.shared_read_blocks || 0) > (node.shared_hit_blocks || 0)) {
          recommendations.push("Increase shared buffer size to reduce physical reads from disk.");
        }

        // Filter Recommendations
        if (node.filter && node.rows_removed_by_filter && node.rows_removed_by_filter > 50) {
          recommendations.push(`Optimize the filter "${node.filter}"—large number of rows (${node.rows_removed_by_filter}) removed, consider narrowing the condition or adding an index.`);
        }

        // Sort Recommendations
        if (node.sort_method === "external merge" && node.sort_space_used && node.sort_space_used > 4000) {
          recommendations.push(`Optimize sort operation (${node.sort_method})—high disk space used (${node.sort_space_used} KB). Consider increasing work_mem or optimizing the query to avoid external sorting.`);
        }

        // Parallelism Recommendations
        if (!node.parallel_aware && totalBlocks > 1000) {
          recommendations.push("Enable parallel query execution for better performance with large I/O.");
        }

        return recommendations.length > 0 ? recommendations : ["No specific optimizations recommended for this node."];
      };


      // I/O Metrics Visualization
      const IoMetricsVisualization = ({ ioMetrics }: { ioMetrics: IoMetrics }) => {
        // Dynamically generate ioData from ioMetrics
        const ioData = Object.entries(ioMetrics)
          .filter(([key, value]) => value !== undefined && value > 0)
          .map(([key, value]) => {
            const nameMap: { [key: string]: string } = {
              shared_hit_blocks: "Shared Hit",
              shared_read_blocks: "Shared Read",
              shared_dirtied_blocks: "Shared Dirtied",
              shared_written_blocks: "Shared Written",
              local_hit_blocks: "Local Hit",
              local_read_blocks: "Local Read",
              local_dirtied_blocks: "Local Dirtied",
              local_written_blocks: "Local Written",
              temp_read_blocks: "Temp Read",
              temp_written_blocks: "Temp Written",
            };
            return { name: nameMap[key] || key.replace(/_/g, " "), value: value ?? 0 };
          });

        const ioOptions = {
          tooltip: {
            trigger: "axis",
            formatter: "{b}: {c}",
          },
          xAxis: {
            type: "value",
            axisLabel: { formatter: "{value}" },
          },
          yAxis: {
            type: "category",
            data: ioData.map((item) => item.name),
          },
          series: [
            {
              name: "I/O Blocks",
              type: "bar",
              data: ioData.map((item) => item.value),
              itemStyle: {
                color: (params: any) => {
                  const colors = ["#4CAF50", "#2196F3", "#FFC107", "#F44336", "#9C27B0", "#E91E63"];
                  return colors[params.dataIndex % colors.length];
                },
              },
              emphasis: {
                itemStyle: {
                  shadowBlur: 10,
                  shadowColor: "rgba(0, 0, 0, 0.5)",
                },
              },
              barMaxWidth: 20,
            },
          ],
          grid: { left: "10%", right: "10%", bottom: "10%", top: "10%", containLabel: true },
        };

        // Dynamically compute recommendations based on ioMetrics
        const work_mem_conf = result.performance?.config?.work_mem?.value || 0;
        const shared_buffers_conf = result.performance?.config?.shared_buffers || {};
        const effective_cache_size_conf = result.performance?.config?.effective_cache_size || {};
        const maintenance_work_mem_conf = result.performance?.config?.maintenance_work_mem?.value || 0;
        const checkpoint_timeout_conf = result.performance?.config?.checkpoint_timeout || {};
        const max_parallel_workers_conf = result.performance?.config?.max_parallel_workers?.value || 0;
        const autovacuum_naptime_conf = result.performance?.config?.autovacuum_naptime || {};

        const totalTempIO = (ioMetrics.temp_read_blocks ?? 0) + (ioMetrics.temp_written_blocks ?? 0);
        const ioRecommendations = [
          totalTempIO > 5000
            ? `Increase \`work_mem\` currently ${(work_mem_conf|| 4096) / 1024}MB to reduce temporary I/O (current temp usage: ${totalTempIO} blocks).`
            : "",
          (ioMetrics.shared_read_blocks ?? 0) > 10000
            ? `Consider adding indexes to reduce ${ioMetrics.shared_read_blocks} shared read blocks and improve cache efficiency.`
            : "",
          (ioMetrics.shared_hit_blocks ?? 0) > 100000
            ? `Cache utilization is good (${ioMetrics.shared_hit_blocks} hits), but monitor with growing data.`
            : "",
          (ioMetrics.shared_dirtied_blocks ?? 0) > 1000
            ? `High ${ioMetrics.shared_dirtied_blocks} shared dirtied blocks detected. Optimize write-heavy operations or increase \`shared_buffers\` currently ${(shared_buffers_conf?.value  || 16384) * (shared_buffers_conf?.unit === "8kB" ? 8 : 1) / 1024}MB to reduce disk contention.`
            : "",
          (ioMetrics.shared_written_blocks ?? 0) > 500
            ? `Significant ${ioMetrics.shared_written_blocks} shared written blocks. Review checkpoint settings or increase \`maintenance_work_mem\` currently ${ (maintenance_work_mem_conf  || 65536) / 1024}MB to optimize maintenance I/O.`
            : "",
          (ioMetrics.local_hit_blocks ?? 0) > 0 || (ioMetrics.local_read_blocks ?? 0) > 0
            ? `Local block activity detected (${ioMetrics.local_hit_blocks ?? 0} hits, ${ioMetrics.local_read_blocks ?? 0} reads). Consider partitioning or parallel query optimization if applicable.`
            : "",
          (ioMetrics.local_dirtied_blocks ?? 0) > 100 || (ioMetrics.local_written_blocks ?? 0) > 100
            ? `Local dirtied (${ioMetrics.local_dirtied_blocks ?? 0}) or written (${ioMetrics.local_written_blocks ?? 0}) blocks are high. Check for excessive temporary table usage or partitioning overhead.`
            : "",
          (ioMetrics.temp_read_blocks ?? 0) > 2000 || (ioMetrics.temp_written_blocks ?? 0) > 2000
            ? `High temporary read (${ioMetrics.temp_read_blocks ?? 0}) or written (${ioMetrics.temp_written_blocks ?? 0}) blocks. Optimize sort/hash operations or adjust \`work_mem\` ${(work_mem_conf|| 4096) / 1024}.`
            : "",
          (ioMetrics.shared_hit_blocks ?? 0) / ((ioMetrics.shared_read_blocks ?? 1) + (ioMetrics.shared_hit_blocks ?? 1)) < 0.9
            ? `Cache hit ratio (${((ioMetrics.shared_hit_blocks ?? 0) / ((ioMetrics.shared_read_blocks ?? 1) + (ioMetrics.shared_hit_blocks ?? 1))).toFixed(2)}) is low. Increase \`effective_cache_size\`  currently ${((effective_cache_size_conf?.value || 524288) * (effective_cache_size_conf?.unit === "8kB" ? 8 : 1) / 1024)/1024}GB or \`shared_buffers\`  currently ${(shared_buffers_conf?.value  || 16384) * (shared_buffers_conf?.unit === "8kB" ? 8 : 1) / 1024}MB to enhance caching.`
            : "",
          (ioMetrics.shared_read_blocks ?? 0) > 5000 && (ioMetrics.shared_hit_blocks ?? 0) < 50000
            ? `Low cache hits (${ioMetrics.shared_hit_blocks ?? 0}) with high reads (${ioMetrics.shared_read_blocks ?? 0}). Increase \`shared_buffers\` (currently 128MB) currently ${(shared_buffers_conf?.value  || 16384) * (shared_buffers_conf?.unit === "8kB" ? 8 : 1) / 1024} to at least 25% of system memory.`
            : "",
          (ioMetrics.shared_dirtied_blocks ?? 0) > 500 && (ioMetrics.shared_written_blocks ?? 0) > 200
            ? `High dirtied (${ioMetrics.shared_dirtied_blocks ?? 0}) and written (${ioMetrics.shared_written_blocks ?? 0}) blocks. Increase \`wal_buffers\` (currently based on shared_buffers) or adjust \`checkpoint_timeout\`  currently ${(checkpoint_timeout_conf?.value || 300)/ 60}min to reduce I/O pressure.`
            : "",
          (ioMetrics.temp_read_blocks ?? 0) + (ioMetrics.temp_written_blocks ?? 0) > 3000 && (ioMetrics.shared_read_blocks ?? 0) > 10000
            ? `High temporary (${totalTempIO}) and shared (${ioMetrics.shared_read_blocks ?? 0}) I/O. Increase \`max_parallel_workers\`  currently ${(max_parallel_workers_conf || 0)} to leverage parallel processing for better resource distribution.`
            : "",
          (ioMetrics.shared_written_blocks ?? 0) > 1000
            ? `Excessive ${ioMetrics.shared_written_blocks} shared written blocks. Increase \`maintenance_work_mem\`  currently ${ (maintenance_work_mem_conf  || 65536) / 1024}MB and consider tuning \`autovacuum_naptime\`  currently ${(autovacuum_naptime_conf.value || 0) / 60}min for better maintenance efficiency.`
            : "",
        ].filter((rec) => rec);

        return (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">I/O Metrics</h3>
            <div className="mb-6">
              <ReactECharts option={ioOptions} style={{ height: "300px", width: "100%" }} />
            </div>
            {ioRecommendations.length > 0 && (
              <div className="bg-green-50 p-4 rounded-lg text-green-700">
                <h4 className="font-medium mb-2">Recommendations:</h4>
                <ul className="list-disc pl-5 space-y-1">
                  {ioRecommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      };

      // // Parallel Execution Visualization
      // const ParallelExecutionVisualization = () => {
      //   const parallelData = [
      //     { name: "Workers Planned", value: parallelMetrics?.entry_points?.workers_planned ?? 0 },
      //     { name: "Workers Launched", value: parallelMetrics?.entry_points?.workers_launched ?? 0 },
      //   ];

        // const parallelOptions = {
        //   tooltip: {
        //     trigger: "item",
        //     formatter: "{b}: {c}",
        //   },
        //   series: [
        //     {
        //       name: "Parallel Usage",
        //       type: "pie",
        //       radius: ["40%", "70%"],
        //       avoidLabelOverlap: false,
        //       label: {
        //         show: false,
        //         position: "center",
        //       },
        //       emphasis: {
        //         label: { show: true, fontSize: 16, fontWeight: "bold" },
        //       },
        //       data: parallelData.map((item) => ({
        //         value: item.value,
        //         name: item.name,
        //       })),
        //       color: ["#FF6384", "#36A2EB"],
        //     },
        //   ],
        // };

      //   // Recommendations based on parallelMetrics
      //   const parallelRecommendations = [
      //     parallelMetrics?.entry_points?.workers_planned && parallelMetrics?.entry_points?.workers_launched && parallelMetrics?.entry_points?.workers_planned > parallelMetrics?.entry_points?.workers_launched
      //       ? "Some workers were not launched . Check `max_parallel_workers` configuration."
      //       : "",
      //     // parallelMetrics.parallel_operations && parallelMetrics.parallel_operations === 1
      //     //   ? "Parallelism is utilized (1 operation). Consider increasing data volume or complexity for better scaling."
      //     //   : "",
      //   ].filter((rec) => rec);

      //   return (
      //     <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
      //       <h3 className="text-xl font-semibold text-gray-800 mb-4">Parallel Execution</h3>
      //       <div className="mb-6 flex justify-center">
      //         <ReactECharts option={parallelOptions} style={{ height: "300px", width: "300px" }} />
      //       </div>
      //       {parallelRecommendations.length > 0 && (
      //         <div className="bg-blue-50 p-4 rounded-lg text-blue-700">
      //           <h4 className="font-medium mb-2">Recommendations:</h4>
      //           <ul className="list-disc pl-5 space-y-1">
      //             {parallelRecommendations.map((rec, index) => (
      //               <li key={index}>{rec}</li>
      //             ))}
      //           </ul>
      //         </div>
      //       )}
      //     </div>
      //   );
      // };



      const ParallelExecutionVisualization = () => {
        // Extract parallel metrics from the result with proper typing
        const parallelMetrics = result?.performance?.parallel_metrics || {
          entry_points: {},
          parallel_aware_ops: [],
          worker_executed_ops: [],
        };
        console.log("parallelMetrics:", parallelMetrics);
      
        // Prepare pie chart data with type safety
        const parallelData = [
          { name: "Workers Planned", value: result?.performance?.parallel_metrics_breakdown?.workers_planned ?? 0 },
          { name: "Workers Launched", value: result?.performance?.parallel_metrics_breakdown?.workers_launched ?? 0},
        ];

        console.log("parallelData:", parallelData);
      
        const parallelOptions = {
          tooltip: {
            trigger: "item",
            formatter: "{b}: {c}",
          },
          series: [
            {
              name: "Parallel Usage",
              type: "pie",
              radius: ["40%", "70%"],
              avoidLabelOverlap: false,
              label: {
                show: false,
                position: "center",
              },
              emphasis: {
                label: { show: true, fontSize: 16, fontWeight: "bold" },
              },
              data: parallelData.map((item) => ({
                value: item.value,
                name: item.name,
              })),
              color: ["#FF6384", "#36A2EB"],
            },
          ],
        };
        /// Dynamic recommendations with type safety and adaptive thresholds
        const parallelRecommendations = [
          // Check if planned workers exceed launched workers
          result?.performance?.parallel_metrics_breakdown?.workers_planned != null &&
          result?.performance?.parallel_metrics_breakdown?.workers_launched != null &&
          result?.performance?.parallel_metrics_breakdown?.workers_planned > result?.performance?.parallel_metrics_breakdown?.workers_launched
            ? `Some workers were not launched (Planned: ${result?.performance?.parallel_metrics_breakdown?.workers_planned}, Launched: ${result?.performance?.parallel_metrics_breakdown?.workers_launched}). Check 'max_parallel_workers' or resource availability.`
            : "Planned workers are fully launched.",
          // Assess utilization of parallel-aware operations
          (parallelMetrics.parallel_aware_ops?.length ?? 0) > 0
            ? `Parallelism is utilized with ${parallelMetrics.parallel_aware_ops?.length ?? 0} parallel-aware operations (e.g., ${parallelMetrics.parallel_aware_ops
                ?.map((op: ParallelAwareOPs) => op.node_type)
                .join(", ") || "N/A"}). Optimize data distribution for better scaling.`
            : "No parallel-aware operations detected. Consider enabling parallelism with larger datasets or complex joins.",
          // Evaluate worker execution
          parallelMetrics.worker_executed_ops?.some((op: WorkerExecutedOPs) => (op.worker_count ?? 0) > 0)
            ? `Worker execution observed for ${parallelMetrics.worker_executed_ops
                .filter((op: WorkerExecutedOPs) => (op.worker_count ?? 0) > 0)
                .map((op: WorkerExecutedOPs) => op.node_type)
                .join(", ")}. Review worker stats for performance tuning (e.g., sort space or cache usage).`
            : "No significant worker execution detected. Increase parallelism settings if applicable.",
          // Check for memory or disk usage issues with dynamic thresholds
          (() => {
            const workMemKB = result?.performance?.config?.work_mem?.value ?? 4096; // Default 4MB in KB
            const thresholdSortSpace = workMemKB * 0.75; // 75% of work_mem as threshold
            const thresholdPeakMemory = workMemKB * 0.5; // 50% of work_mem as threshold

            return parallelMetrics.worker_executed_ops
              ?.filter((op: WorkerExecutedOPs) => op.worker_stats?.length)
              .some((op: WorkerExecutedOPs) =>
                (op.worker_stats || []).some((stat: Record<string, any>) => 
                  (stat["Sort Space Used"] || 0) > thresholdSortSpace || 
                  (stat["Peak Memory Usage"] || 0) > thresholdPeakMemory
                )
              )
              ? `High memory or disk usage detected in worker operations (e.g., operations using more than ${thresholdSortSpace.toFixed(0)} KB sort space or ${thresholdPeakMemory.toFixed(0)} KB peak memory). Consider increasing 'work_mem' (currently ${workMemKB / 1024} MB) or optimizing the query to reduce spills.`
              : "";
          })(),
        ].filter((rec) => rec);
      
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Parallel Execution</h3>
            <div className="mb-6 flex justify-center">
              <ReactECharts option={parallelOptions} style={{ height: "300px", width: "300px" }} />
            </div>
            {parallelRecommendations.length > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg text-blue-700">
                <h4 className="font-medium mb-2">Recommendations:</h4>
                <ul className="list-disc pl-5 space-y-1">
                  {parallelRecommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      };

      return (
        <div className="space-y-8">


        {/* Complexity Results */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Query Structure Complexity Results</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              {Object.entries(complexityResults).map(([key, value]) => (
                <li key={key} className="flex justify-between">
                  <span>{key}:</span>
                  <span className="font-medium">{value}</span>
                </li>
              ))}
            </ul>
          </div>
  
          {/* Breakdown (Pie Chart) */}
          {pieData.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Complexity Breakdown</h3>
              <ReactECharts option={pieOption} style={{ height: "300px", width: "100%" }} />
            </div>
          )}
  
          {/* Detailed Breakdown (Sunburst Chart) */}
          {sunburstData.children.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Detailed Complexity Breakdown</h3>
              <ReactECharts option={sunburstOption} style={{ height: "400px", width: "100%" }} />
            </div>
          )}  





          {/* Relation Info */}
          {relationInfo.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Relation Info</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-gray-700">Relation</th>
                      <th className="px-4 py-2 text-left text-gray-700">Type</th>
                      <th className="px-4 py-2 text-left text-gray-700">Live Tuples</th>
                      <th className="px-4 py-2 text-left text-gray-700">Dead Tuples</th>
                      <th className="px-4 py-2 text-left text-gray-700">Total Size</th>
                      <th className="px-4 py-2 text-left text-gray-700">Details</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {relationInfo.map((rel: RelationInfo, idx: number) => (
                      <tr key={idx} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2 text-gray-900">{rel.relname}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.reltype}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.live_tup}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.dead_tup}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.total_size}</td>
                        <td className="px-4 py-2">
                          <details>
                            <summary className="text-blue-600 cursor-pointer">View Details</summary>
                            <div className="mt-2 space-y-2 text-gray-700">
                              <p>
                                <strong>Indexes:</strong> {rel.indexes?.join(", ") || "N/A"}
                              </p>
                              <p>
                                <strong>Constraints:</strong> {rel.constraints?.join(", ") || "N/A"}
                              </p>
                              <p>
                                <strong>Table Size:</strong> {rel.table_size || "N/A"}
                              </p>
                              <p>
                                <strong>Indexes Size:</strong> {rel.indexes_size || "N/A"}
                              </p>
                            </div>
                          </details>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}


          {/* Query Complexity Score */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
          <TooltipProvider>
            <Tooltip>
                      <TooltipTrigger asChild><strong>
                        <span className="cursor-help">Query Complexity Score</span></strong>  
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs text-sm">
                          A composite score (out of 300) reflecting the complexity of the SQL query structure, including factors like joins, subqueries, and aggregations.
                        </p>
                      </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <div className="text-3xl font-bold text-blue-600 bg-blue-50 p-4 rounded-lg">
              {score}/300
            </div>
            {/* Hint text */}
            <div className="mt-2 text-sm text-gray-500 italic">
              Higher value means higher complexity.
            </div>
          </div>


          {/* Breakdown Chart */}
          {breakdownData.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Score Breakdown</h3>
              <ReactECharts option={breakdownOption} style={{ height: "400px", width: "100%" }} />
              <TooltipProvider>
              <Tooltip>
                        <TooltipTrigger asChild><strong>
                          <span className="cursor-help">Raw Score</span></strong>  
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="max-w-xs text-sm">
                            Raw score before normalization to a 300-point scale.
                          </p>
                        </TooltipContent>
                </Tooltip>
            </TooltipProvider>
              <div className="text-3xl font-bold text-blue-600 bg-blue-50 p-4 rounded-lg">
              {rawScore}
            </div>
            </div>
          )}
  
          
  
          {/* Recommendations */}
          {recommendations.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Recommendations</h3>
              <div className="space-y-2">
                {recommendations.map((rec: string, idx: number) => {
                  const parts = rec.split("→");
                  const before = parts[0] ? parts[0].trim() : "No title";
                  const after = parts.length > 1 ? parts.slice(1).join("→").trim() : "No details";
                  return (
                    <details key={idx} className="bg-gray-50 p-4 rounded-lg">
                      <summary className="text-gray-700 font-medium cursor-pointer">
                        {before} →
                      </summary>
                      <p className="text-gray-600 mt-2">{after}</p>
                    </details>
                  );
                })}
              </div>
            </div>
          )}  









          {/* Execution Plan Details */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Execution Plan Details</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <TooltipProvider>
                {/* Startup Cost */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Startup Cost:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Estimated cost to produce the first row. Based on PostgreSQL’s cost model.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{startupCost.toFixed(2)}</span>
                </li>
                {/* Total Cost */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Total Cost:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Estimated cost to produce all rows. Used by the planner to choose the cheapest plan.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{totalCost.toFixed(2)}</span>
                </li>
                {/* Planned Rows */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Planned Rows:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Estimated number of rows PostgreSQL expects this plan node to output.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{costMetrics.plan_rows}</span>
                </li>
               {/* Actual Rows */}
               <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Actual Rows:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Actual number of rows produced by the query.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{costMetrics.actual_rows}</span>
                </li>
                {/* Row prediction accuracy */}
               <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Row prediction accuracy:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Percentage indicating how accurate the row count prediction made by the planner.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{costMetrics.row_misestimation_percent?.toFixed(2)}%</span>
                </li>
                {/* Total rows processed */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Total rows processed</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                      The sum of all rows read/processed by every node in the plan, including intermediate results.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium"> {rowMetrics.total_tuples_processed}</span>
                </li>
                {/* Work Inflation */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Work Inflation</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                      Indicates by what percentage the plan processed more rows than it needed to return
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{rowMetrics.work_amplification_percent}%</span>
                </li>
                {/* Heaviest Startup Node */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Heaviest startup Node</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Node which takes longest time to execute the very first row, indicating potential bottlenecks in query initiation.Here root node is not considered 
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{heavyStartupNode.node_type}(ID:{heavyStartupNode.id}) ({heavyStartupNode.actual_startup_time?.toFixed(3)} ms)</span>
                </li>
                {/* Heaviest Node */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Heaviest Node Type</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Node which takes longest time to execute the query, indicating potential bottlenecks in overall query execution.Here root node is not considered.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium"> {heaviestNode.node_type}(ID:{heaviestNode.id})({heaviestNode.actual_total_time?.toFixed(3)} ms)</span>
                </li>
                {/* Worst node */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Planning Bottleneck Node</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Planner’s worst prediction, potentially the main cause of performance issues. Low row prediction accuracy can lead to inefficient plans and slow queries.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium"> {worstNode.node_type}(ID:{worstNode.id})({lowPrediction?.toFixed(2)} %)</span>
                </li>
              </TooltipProvider>
              <li className="flex justify-between">
                <span>Total Query Time:</span>
                <span className="font-medium">{totalQueryTime.toFixed(2)} ms</span>
              </li>
              <li className="flex justify-between">
                <span>Execution Time:</span>
                <span className="font-medium">{executionTime.toFixed(2)} ms</span>
              </li>
            </ul>
          </div>


          {/* Flame-Tree Graph */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Node-wise Execution Time Breakdown</h3>
            <p className="text-gray-600 mb-4">
              Hover over nodes for full metrics. 
            </p>
            <ReactECharts
              option={flameTreeOption}
              style={{ height: "600px", width: "100%" }}
            />
          </div>





          {/* Execution Plan Tree */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Execution Plan Tree</h3>
            <p className="text-gray-600 mb-4">
              Hover over nodes to see detailed metrics. The tree represents the hierarchical flow of execution.
            </p>
            <p className="text-gray-600 mb-4">
            Click on a node to see detailed metrics and recommendations.
            </p>
            {treeRoots.length > 0 ? (
              treeRoots.map((root, index) => <NodeTree key={index} node={root} />)
            ) : (
              <p className="text-gray-500">No execution plan data available.</p>
            )}
          </div>





          {/* Node Details Modal */}
          {selectedNode && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-xl shadow-lg w-full max-w-md">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">
                Node Details: {selectedNode.node_type} (ID: {selectedNode.id})
              </h3>
              <div className="space-y-4">
                <div>
                  <ul className="text-gray-600 space-y-2">
                    {selectedNode.actual_startup_time !== undefined && selectedNode.actual_startup_time > 0 && (
                      <li><strong>Startup Time:</strong> {selectedNode.actual_startup_time.toFixed(3)} ms</li>
                    )}
                    {selectedNode.actual_total_time !== undefined && selectedNode.actual_total_time > 0 && (
                      <li><strong>Total Time:</strong> {selectedNode.actual_total_time.toFixed(3)} ms</li>
                    )}
                    {selectedNode.percent_of_total_time !== undefined && selectedNode.percent_of_total_time > 0 && (
                      <li><strong>% of Total Time:</strong> {selectedNode.percent_of_total_time.toFixed(2)}%</li>
                    )}
                    {selectedNode.shared_hit_blocks !== undefined && selectedNode.shared_hit_blocks > 0 && (
                      <li><strong>Shared Hit Blocks:</strong> {selectedNode.shared_hit_blocks}</li>
                    )}
                    {selectedNode.shared_read_blocks !== undefined && selectedNode.shared_read_blocks > 0 && (
                      <li><strong>Shared Read Blocks:</strong> {selectedNode.shared_read_blocks}</li>
                    )}
                    {selectedNode.shared_written_blocks !== undefined && selectedNode.shared_written_blocks > 0 && (
                      <li><strong>Shared Written Blocks:</strong> {selectedNode.shared_read_blocks}</li>
                    )}
                    {selectedNode.shared_dirtied_blocks !== undefined && selectedNode.shared_dirtied_blocks > 0 && (
                      <li><strong>Shared dirtied Blocks:</strong> {selectedNode.shared_dirtied_blocks}</li>
                    )}
                    {selectedNode.local_hit_blocks !== undefined && selectedNode.local_hit_blocks > 0 && (
                      <li><strong>local Hit Blocks:</strong> {selectedNode.local_hit_blocks}</li>
                    )}
                    {selectedNode.local_read_blocks !== undefined && selectedNode.local_read_blocks > 0 && (
                      <li><strong>local Read Blocks:</strong> {selectedNode.local_read_blocks}</li>
                    )}
                    {selectedNode.local_written_blocks !== undefined && selectedNode.local_written_blocks > 0 && (
                      <li><strong>local Written Blocks:</strong> {selectedNode.local_read_blocks}</li>
                    )}
                    {selectedNode.local_dirtied_blocks !== undefined && selectedNode.local_dirtied_blocks > 0 && (
                      <li><strong>local dirtied Blocks:</strong> {selectedNode.local_dirtied_blocks}</li>
                    )}
                    {selectedNode.temp_read_blocks !== undefined && selectedNode.temp_read_blocks > 0 && (
                      <li><strong>temp Read Blocks:</strong> {selectedNode.temp_read_blocks}</li>
                    )}
                    {selectedNode.temp_written_blocks !== undefined && selectedNode.temp_written_blocks > 0 && (
                      <li><strong>temp Written Blocks:</strong> {selectedNode.temp_read_blocks}</li>
                    )}
                    {selectedNode.filter && selectedNode.filter !== "N/A" && (
                      <li><strong>Filter:</strong> {selectedNode.filter}</li>
                    )}
                    {selectedNode.rows_removed_by_filter !== undefined && selectedNode.rows_removed_by_filter > 0 && (
                      <li><strong>Rows Removed by Filter:</strong> {selectedNode.rows_removed_by_filter}</li>
                    )}
                    {selectedNode.sort_method && selectedNode.sort_method !== "N/A" && (
                      <li><strong>Sort Method:</strong> {selectedNode.sort_method}</li>
                    )}
                    {selectedNode.sort_space_used !== undefined && selectedNode.sort_space_used > 0 && (
                      <li><strong>Sort Space Used:</strong> {selectedNode.sort_space_used} KB</li>
                    )}
                    {selectedNode.relation_name && selectedNode.relation_name !== "N/A" && (
                      <li><strong>Relation Name:</strong> {selectedNode.relation_name}</li>
                    )}
                    {selectedNode.parallel_aware !== undefined && selectedNode.parallel_aware && (
                      <li><strong>Parallel Aware:</strong> Yes</li>
                    )}
                    {selectedNode.workers_planned !== undefined && selectedNode.workers_planned > 0 && (
                      <li><strong>Workers planned</strong> {selectedNode.workers_planned}</li>
                    )}
                    {selectedNode.workers_launched !== undefined && selectedNode.workers_launched > 0 && (
                      <li><strong>Workers launched</strong> {selectedNode.workers_launched}</li>
                    )}
                    

                    {selectedNode.async_capable !== undefined && selectedNode.async_capable && (
                      <li><strong>Async Capable:</strong> Yes</li>
                    )}
                    {selectedNode.sort_space_type && selectedNode.sort_space_type !== "N/A" && (
                      <li><strong>Sort Space Type:</strong> {selectedNode.sort_space_type}</li>
                    )}
                    {selectedNode.alias && selectedNode.alias !== "N/A" && (
                      <li><strong>Alias:</strong> {selectedNode.alias}</li>
                    )}
                    {selectedNode.parent_relationship && selectedNode.parent_relationship !== "N/A" && (
                      <li><strong>Parent Relationship:</strong> {selectedNode.parent_relationship}</li>
                    )}
                  </ul>
                </div>
                <div>
                    <h4 className="text-md font-medium text-gray-700">Recommendations</h4>
                    <ul className="text-gray-600 space-y-2 list-disc pl-5">
                      {getRecommendations(selectedNode).map((rec, index) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <button
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  onClick={() => setSelectedNode(null)}
                >
                  Close
                </button>
              </div>
            </div>
          )}


          {/* IO Metrics */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">I/O Metrics</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <li className="flex justify-between">
                <span>Shared Hit Blocks:</span>
                <span>{ioMetrics["shared_hit_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>Shared Read Blocks:</span>
                <span>{ioMetrics["shared_read_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>Shared Written Blocks:</span>
                <span>{ioMetrics["shared_written_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>Shared Dirtied Blocks:</span>
                <span>{ioMetrics["shared_dirtied_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>local Hit Blocks:</span>
                <span>{ioMetrics["local_hit_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>local Read Blocks:</span>
                <span>{ioMetrics["local_read_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>local Written Blocks:</span>
                <span>{ioMetrics["local_written_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>local Dirtied Blocks:</span>
                <span>{ioMetrics["local_dirtied_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>temp Read Blocks:</span>
                <span>{ioMetrics["temp_read_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>temp Written Blocks:</span>
                <span>{ioMetrics["temp_written_blocks"]}</span>
              </li></ul><br></br>
              <h5 className="text-xl font-semibold text-gray-800 mb-4">Parallel Execution</h5>
              <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2 mt-4">
              <li className="flex justify-between">
                <span>Workers Planned:</span>
                <span>{result?.performance?.parallel_metrics_breakdown?.workers_planned}</span>
              </li>
              <li className="flex justify-between">
                <span>Workers Launched:</span>
                <span>{result?.performance?.parallel_metrics_breakdown?.workers_launched}</span>
              </li>
              <li className="flex justify-between">
                <span>Parallel Operations:</span>
                <span>{result?.performance?.parallel_metrics_breakdown?.parallel_operations}</span>
              </li>
            </ul>
          </div>


          <div className="container mx-auto p-4 space-y-6">
            <IoMetricsVisualization ioMetrics={ioMetrics} />
            <ParallelExecutionVisualization />
          </div>


          {/* Query Execution plan score */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 mt-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Query Execution Plan Score</h3>
          <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
            {Object.entries(queryScore).map(([key, value]) => (
              <li key={key} className="flex justify-between">
                <span>{key}:</span>
                <span className="font-medium">{value}</span>
              </li>
            ))}
            <li className="flex justify-between">
              <span>Grade:</span>
              <span className="font-medium">{grade}</span>
            </li>
                        {/* Hint text */}
            <div className="mt-2 text-sm text-gray-500 italic">
              Higher value means higher performance.
            </div>
          </ul>
          </div>
  
        </div>
      );
    } else {
      
      return (
        <div className="space-y-8">
          {/* Execution Plan Details (can remain outside if not dependent on nodes) */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Execution Plan Details</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <TooltipProvider>
                {/* Startup Cost */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Startup Cost:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Estimated cost to produce the first row. Based on PostgreSQL’s cost model.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{startupCost.toFixed(2)}</span>
                </li>
                {/* Total Cost */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Total Cost:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Estimated cost to produce all rows. Used by the planner to choose the cheapest plan.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{totalCost.toFixed(2)}</span>
                </li>
                {/* Planned Rows */}
                <li className="flex justify-between">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help">Planned Rows:</span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs text-sm">
                        Estimated number of rows PostgreSQL expects this plan node to output.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="font-medium">{costMetrics.plan_rows}</span>
                </li>
              </TooltipProvider>
              <li className="flex justify-between">
                <span>Execution Time:</span>
                <span className="font-medium">{executionTime.toFixed(2)} ms</span>
              </li>
            </ul>
          </div>
  
          {/* Other sections that don’t depend on nodes can stay here */}
          {/* Score, Scores & Overall Grade, etc. */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Score</h3>
            <div className="text-3xl font-bold text-blue-600 bg-blue-50 p-4 rounded-lg">
              {score}
            </div>
          </div>
  
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Overall Score</h3>
            <div className="text-3xl font-bold text-blue-600 bg-blue-50 p-4 rounded-lg">
              {scores.overall_score?.toFixed(2) || 0} / 100
            </div>
            <div className="mt-2 text-lg font-semibold text-gray-700">
              Grade: <span className="text-purple-600">{scores.grade || "N/A"}</span>
            </div>
          </div>
  
          {/* Startup & Execution Metrics */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Execution Metrics</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <li className="flex justify-between">
                <span>Total Startup Time:</span>
                <span>{startupMetrics.total_startup_time?.toFixed(3)} ms</span>
              </li>
              <li className="flex justify-between">
                <span>Total Exec Time:</span>
                <span>{startupMetrics.total_exec_time?.toFixed(3)} ms</span>
              </li>
              <li className="flex justify-between">
                <span>Max Startup:</span>
                <span>
                  {startupMetrics.max_startup?.toFixed(3)} ms ({startupMetrics.max_node})
                </span>
              </li>
              <li className="flex justify-between">
                <span>Max Total:</span>
                <span>{startupMetrics.max_total?.toFixed(3)} ms</span>
              </li>
              <li className="flex justify-between">
                <span>Root Total Time:</span>
                <span>{startupMetrics.root_total_time?.toFixed(3)} ms</span>
              </li>
            </ul>
          </div>
  
          {/* Cost Metrics */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Cost Metrics</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <li className="flex justify-between">
                <span>Startup Cost:</span>
                <span>{costMetrics.startup_cost?.toFixed(2)}</span>
              </li>
              <li className="flex justify-between">
                <span>Total Cost:</span>
                <span>{costMetrics.total_cost?.toFixed(2)}</span>
              </li>
              <li className="flex justify-between">
                <span>Plan Rows:</span>
                <span>{costMetrics.plan_rows}</span>
              </li>
            </ul>
          </div>
  
          {/* Row Metrics */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Row Metrics</h3>
            <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
              Total Rows Processed: <span className="font-medium">{rowMetrics.total_tuples_processed}</span>
            </p>
          </div>
  
          {/* IO Metrics */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">I/O Metrics</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <li className="flex justify-between">
                <span>Shared Hit Blocks:</span>
                <span>{ioMetrics["shared_hit_blocks"]}</span>
              </li>
              <li className="flex justify-between">
                <span>Shared Read Blocks:</span>
                <span>{ioMetrics["shared_read_blocks"]}</span>
              </li>
            </ul>
          </div>
  
          {/* Parallel Metrics */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Parallel Execution</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <li className="flex justify-between">
                <span>Workers Planned:</span>
                <span>{parallelMetrics?.entry_points?.workers_planned}</span>
              </li>
              <li className="flex justify-between">
                <span>Workers Launched:</span>
                <span>{parallelMetrics?.entry_points?.workers_launched}</span>
              </li>
              <li className="flex justify-between">
                <span>Parallel Operations:</span>
                {/* <span>{parallelMetrics.parallel_operations}</span> */}
              </li>
            </ul>
          </div>
  
          {/* Score Breakdown */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Score Breakdown</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              <li className="flex justify-between">
                <span>Execution Time Score:</span>
                <span>{scores.execution_time_score}</span>
              </li>
              <li className="flex justify-between">
                <span>Startup Score:</span>
                <span>{scores.startup_score?.toFixed(2)}</span>
              </li>
              <li className="flex justify-between">
                <span>Row Efficiency Score:</span>
                <span>{scores.row_efficiency_score}</span>
              </li>
              <li className="flex justify-between">
                <span>I/O Score:</span>
                <span>{scores.io_score}</span>
              </li>
              {/* <li className="flex justify-between">
                <span>Parallel Score:</span>
                <span>{scores.parallel_score}</span>
              </li> */}
              <li className="flex justify-between">
                <span>Planning Score:</span>
                <span>{scores.planning_score}</span>
              </li>
            </ul>
          </div>
  
          {/* Breakdown Chart
          {breakdownData.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Score Breakdown</h3>
              <ReactECharts option={breakdownOption} style={{ height: "400px", width: "100%" }} />
            </div>
          )} */}
  
          {/* Complexity Results */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Complexity Results</h3>
            <ul className="text-gray-700 bg-gray-50 p-4 rounded-lg space-y-2">
              {Object.entries(complexityResults).map(([key, value]) => (
                <li key={key} className="flex justify-between">
                  <span>{key}:</span>
                  <span className="font-medium">{value}</span>
                </li>
              ))}
            </ul>
          </div>
  
          {/* Breakdown (Pie Chart) */}
          {pieData.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Complexity Breakdown</h3>
              <ReactECharts option={pieOption} style={{ height: "300px", width: "100%" }} />
            </div>
          )}
  
          {/* Detailed Breakdown (Sunburst Chart) */}
          {sunburstData.children.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Detailed Complexity Breakdown</h3>
              <ReactECharts option={sunburstOption} style={{ height: "400px", width: "100%" }} />
            </div>
          )}
  
          {/* Recommendations */}
          {recommendations.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Recommendations</h3>
              <div className="space-y-2">
                {recommendations.map((rec: string, idx: number) => {
                  const parts = rec.split("→");
                  const before = parts[0] ? parts[0].trim() : "No title";
                  const after = parts.length > 1 ? parts.slice(1).join("→").trim() : "No details";
                  return (
                    <details key={idx} className="bg-gray-50 p-4 rounded-lg">
                      <summary className="text-gray-700 font-medium cursor-pointer">
                        {before} →
                      </summary>
                      <p className="text-gray-600 mt-2">{after}</p>
                    </details>
                  );
                })}
              </div>
            </div>
          )}
  
          {/* Relation Info */}
          {relationInfo.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Relation Info</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-gray-700">Relation</th>
                      <th className="px-4 py-2 text-left text-gray-700">Type</th>
                      <th className="px-4 py-2 text-left text-gray-700">Live Tuples</th>
                      <th className="px-4 py-2 text-left text-gray-700">Dead Tuples</th>
                      <th className="px-4 py-2 text-left text-gray-700">Total Size</th>
                      <th className="px-4 py-2 text-left text-gray-700">Details</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {relationInfo.map((rel: RelationInfo, idx: number) => (
                      <tr key={idx} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2 text-gray-900">{rel.relname}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.reltype}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.live_tup}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.dead_tup}</td>
                        <td className="px-4 py-2 text-gray-900">{rel.total_size}</td>
                        <td className="px-4 py-2">
                          <details>
                            <summary className="text-blue-600 cursor-pointer">View Details</summary>
                            <div className="mt-2 space-y-2 text-gray-700">
                              <p>
                                <strong>Indexes:</strong> {rel.indexes?.join(", ") || "N/A"}
                              </p>
                              <p>
                                <strong>Constraints:</strong> {rel.constraints?.join(", ") || "N/A"}
                              </p>
                              <p>
                                <strong>Table Size:</strong> {rel.table_size || "N/A"}
                              </p>
                              <p>
                                <strong>Indexes Size:</strong> {rel.indexes_size || "N/A"}
                              </p>
                            </div>
                          </details>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      );
    }
  };

  const renderOptimized = () => {
    
    const optimized_query = OptimizedResult?.optimized_query;
    if (!optimized_query || loading) {
      return (
        <div className="bg-gray-50 p-8 rounded-xl shadow-lg border border-gray-200 text-center">
          <p className="text-gray-400 italic">No Optimized query available</p>
        </div>
      );
    }  
    return (
      <div className="space-y-8">
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Optimized Query</h3>
          <pre className="text-sm text-gray-700 bg-gray-50 p-4 rounded-xl overflow-x-auto font-mono">
            {optimized_query}
          </pre>
        </div>
      </div>
    );
  };
  
  const renderRecommendations = () => {
    const recommendations = AiRecommendEngine?.recommendations ?? [];
  
    if (recommendations.length === 0) {
      return (
        <div className="bg-gray-50 p-8 rounded-xl shadow-lg border border-gray-200 text-center">
          <p className="text-gray-400 italic">No recommendations available</p>
        </div>
      );
    }
  
    return (
      <div className="space-y-8">
        <h3 className="text-3xl font-bold text-gray-900 mb-6">AI Recommendations</h3>
  
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recommendations.map((rec, idx) => {
            // Determine priority with case-insensitive matching
            let priority = "Low";
            let icon = "✅";
            let borderColor = "border-green-400";
            const lowerRec = rec.toLowerCase();
  
            if (lowerRec.includes("high priority") || lowerRec.includes("(high)")) {
              priority = "High";
              icon = "🚨";
              borderColor = "border-red-500";
            } else if (lowerRec.includes("medium priority") || lowerRec.includes("(medium)")) {
              priority = "Medium";
              icon = "⚠️";
              borderColor = "border-yellow-400";
            }
            
            
  
            // Clean recommendation text with improved regex
            let cleanRec = rec
              .replace(/\*\*/g, '') // Remove bold markers
              .replace(/\s*\((?:high|medium|low)(?: priority)?\)/gi, '') // Remove (High), (High Priority), etc.
              .trim();

  
            // Fallback for empty or incomplete recommendations
            if (!cleanRec) {
              cleanRec = "Details unavailable for this recommendation.";
            }
  
            return (
              <div
                key={idx}
                className={`relative bg-white border-l-4 ${borderColor} p-6 rounded-xl shadow-md hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    {icon} {priority}
                  </span>
                </div>
                <p className="mt-4 text-gray-700 text-sm leading-relaxed whitespace-pre-line">
                  {cleanRec}
                </p>
                <div className="absolute top-0 right-0 h-full w-1 rounded-l-full bg-gradient-to-b from-transparent to-white opacity-20 pointer-events-none"></div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };
  

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center h-40">
          <svg
            className="animate-spin h-8 w-8 text-blue-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        </div>
      );
    }

    switch (activeTab) {
      case "analysis":
        return renderAnalysis();
      case "optimize":
        return renderOptimized();
      case "recommend":
        return renderRecommendations();
      default:
        return (
          <pre className="text-sm text-gray-700 bg-gray-50 p-4 rounded-xl overflow-x-auto font-mono">
            {JSON.stringify(result, null, 2)}
          </pre>
        );
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-100 to-blue-50 p-6 sm:p-8 lg:p-12 flex justify-center">
      <div className="max-w-5xl w-full space-y-8">
        <motion.h1
          className="text-4xl sm:text-5xl font-extrabold text-center text-gray-800 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          PostgreSQL Query Analyzer
        </motion.h1>

        {/* DB Connection Card */}
        <motion.div
          className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100 hover:shadow-2xl transition-shadow duration-300"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Database Connection & OpenRouter Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {["host", "port", "database", "user", "password"].map((field) => (
              <input
                key={field}
                type={field === "password" ? "password" : "text"}
                value={(connection as any)[field]}
                placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                onChange={(e) => setConnection({ ...connection, [field]: e.target.value })}
                className="border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition-all duration-200 bg-gray-50 text-gray-700 placeholder-gray-400"
              />
            ))}
            {/* <input
              type="password"
              value={openRouterApiKey}
              placeholder="API Key"
              onChange={(e) => setOpenRouterApiKey(e.target.value)}
              className="border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition-all duration-200 bg-gray-50 text-gray-700 placeholder-gray-400"
            />
            <input
              type="text"
              value={openRouterModel}
              placeholder="AI Model"
              onChange={(e) => setOpenRouterModel(e.target.value)}
              className="border border-gray-300 p-3 rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition-all duration-200 bg-gray-50 text-gray-700 placeholder-gray-400"
            /> */}
          </div>
          <button
            onClick={connectDB}
            disabled={loading}
            className={`mt-6 w-full sm:w-auto bg-gradient-to-r from-blue-500 to-blue-700 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-blue-800 transition-all duration-200 flex items-center justify-center ${
              loading ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {loading ? (
              <svg
                className="animate-spin h-5 w-5 mr-2 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            ) : null}
            {connected ? "Reconnect" : "Connect"}
          </button>
        </motion.div>

        {/* SQL Query Card */}
        <motion.div
          className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100 hover:shadow-2xl transition-shadow duration-300"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">SQL Query</h2>
          <textarea
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            rows={8}
            className="border border-gray-300 p-4 w-full rounded-xl font-mono text-sm bg-gray-50 focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none transition-all duration-200 placeholder-gray-400"
            placeholder="Write your SQL query here..."
          />
          <div className="flex flex-wrap gap-3 mt-6">
            <button
              onClick={() => callAPI("analyze", "analysis")}
              disabled={loading || !connected}
              className="bg-gradient-to-r from-green-500 to-green-700 text-white px-6 py-3 rounded-xl font-semibold hover:from-green-600 hover:to-green-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Analyze
            </button>
            <button
              onClick={() => callAPI("optimize", "optimize")}
              disabled={loading || !connected}
              className="bg-gradient-to-r from-purple-500 to-purple-700 text-white px-6 py-3 rounded-xl font-semibold hover:from-purple-600 hover:to-purple-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Optimize
            </button>
            <button
              onClick={() => callAPI("recommend", "recommend")}
              disabled={loading || !connected}
              className="bg-gradient-to-r from-orange-500 to-orange-700 text-white px-6 py-3 rounded-xl font-semibold hover:from-orange-600 hover:to-orange-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Recommend
            </button>
          </div>
        </motion.div>

        {/* Results Card */}
          <motion.div
            className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 border border-gray-100 hover:shadow-2xl transition-shadow duration-300"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="flex gap-6 border-b border-gray-200 pb-3 mb-6">
              <button
                onClick={() => setActiveTab("analysis")}
                className={`text-lg font-medium pb-2 transition-colors duration-200 ${
                  activeTab === "analysis"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Analysis
              </button>
              <button
                onClick={() => setActiveTab("optimize")}
                className={`text-lg font-medium pb-2 transition-colors duration-200 ${
                  activeTab === "optimize"
                    ? "text-purple-600 border-b-2 border-purple-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Optimized Query
              </button>
              <button
                onClick={() => setActiveTab("recommend")}
                className={`text-lg font-medium pb-2 transition-colors duration-200 ${
                  activeTab === "recommend"
                    ? "text-orange-600 border-b-2 border-orange-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Recommendations
              </button>
            </div>
            {renderContent()}
          </motion.div>
      </div>
    </main>
  );
}