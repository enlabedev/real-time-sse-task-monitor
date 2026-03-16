import { useState, useEffect } from "react";
import { Play, CheckCircle2, Loader2, Clock, Activity, Server } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface TaskResult {
  metric: number;
  processed_at: string;
}

interface Task {
  id: string;
  status: "pending" | "processing" | "done";
  progress: number;
  result?: TaskResult;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLaunching, setIsLaunching] = useState(false);

  const launchTask = async () => {
    setIsLaunching(true);
    try {
      const response = await fetch("http://localhost:8000/task", { method: "POST" });
      const { task_id } = await response.json();
      
      // Add to local state
      const newTask: Task = { id: task_id, status: "pending", progress: 0 };
      setTasks(prev => [newTask, ...prev]);
    } catch (error) {
      console.error("Failed to launch task:", error);
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">TaskStreamer</h1>
              <p className="text-xs text-zinc-500 font-mono uppercase tracking-widest">SSE Real-time Monitor</p>
            </div>
          </div>
          
          <button
            onClick={launchTask}
            disabled={isLaunching}
            className="group relative px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold rounded-xl transition-all duration-200 flex items-center gap-2 overflow-hidden"
          >
            {isLaunching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>Lanzar Tarea</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence mode="popLayout">
            {tasks.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="col-span-full py-20 flex flex-col items-center justify-center text-center border-2 border-dashed border-white/5 rounded-3xl"
              >
                <Server className="w-12 h-12 text-zinc-700 mb-4" />
                <h3 className="text-zinc-400 font-medium">No hay tareas activas</h3>
                <p className="text-zinc-600 text-sm mt-1">Presiona el botón para iniciar una simulación</p>
              </motion.div>
            ) : (
              tasks.map((task) => (
                <TaskCard key={task.id} task={task} onUpdate={(updated) => {
                  setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
                }} />
              ))
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

interface TaskCardProps {
  key?: string;
  task: Task;
  onUpdate: (task: Task) => void;
}

function TaskCard({ task, onUpdate }: TaskCardProps) {
  useEffect(() => {
    if (task.status === "done") return;

    const eventSource = new EventSource(`http://localhost:8000/task/${task.id}/stream`);

    eventSource.onmessage = (event) => {
      const updatedTask = JSON.parse(event.data);
      onUpdate(updatedTask);
      
      if (updatedTask.status === "done") {
        eventSource.close();
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [task.id, task.status]);

  const statusConfig = {
    pending: {
      color: "text-amber-400",
      bg: "bg-amber-400/10",
      border: "border-amber-400/20",
      icon: Clock,
      label: "Pendiente",
      bar: "bg-amber-400"
    },
    processing: {
      color: "text-blue-400",
      bg: "bg-blue-400/10",
      border: "border-blue-400/20",
      icon: Loader2,
      label: "Procesando",
      bar: "bg-blue-400"
    },
    done: {
      color: "text-emerald-400",
      bg: "bg-emerald-400/10",
      border: "border-emerald-400/20",
      icon: CheckCircle2,
      label: "Completado",
      bar: "bg-emerald-400"
    }
  };

  const config = statusConfig[task.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-colors"
    >
      <div className="flex items-start justify-between mb-6">
        <div>
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1 block">Task ID</span>
          <h3 className="text-sm font-mono font-medium text-zinc-300">{task.id.slice(0, 8)}</h3>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${config.bg} ${config.border} ${config.color}`}>
          <config.icon className={`w-3.5 h-3.5 ${task.status === 'processing' ? 'animate-spin' : ''}`} />
          <span className="text-[11px] font-bold uppercase tracking-wider">{config.label}</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-zinc-500">Progreso</span>
          <span className={`font-mono font-bold ${config.color}`}>{Math.round(task.progress)}%</span>
        </div>
        
        <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${task.progress}%` }}
            transition={{ type: "spring", bounce: 0, duration: 0.5 }}
            className={`h-full ${config.bar} shadow-[0_0_15px_rgba(0,0,0,0.5)]`}
          />
        </div>

        {task.status === "done" && task.result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 pt-6 border-t border-white/5 grid grid-cols-2 gap-4"
          >
            <div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest block mb-1">Métrica</span>
              <span className="text-lg font-mono font-semibold text-emerald-400">
                {task.result.metric.toFixed(2)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest block mb-1">Finalizado</span>
              <span className="text-[11px] text-zinc-400">
                {new Date(task.result.processed_at).toLocaleTimeString()}
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
