import { useState, useEffect, useRef } from "react";
import { 
  Flame, 
  Clock, 
  Check, 
  Plus, 
  Send, 
  Users, 
  Coffee, 
  Mail, 
  FileText, 
  Sparkles, 
  Star, 
  ArrowRight, 
  Brain, 
  Calendar, 
  CheckCircle2,
  ListTodo
} from "lucide-react";

interface Task {
  id: number;
  name: string;
  deadline: string;
  progress: number;
  urgency: "critical" | "high" | "medium";
  steps: string[];
  color: string;
  category?: string;
  notes?: string;
}

interface Habit {
  name: string;
  done: number[]; // 7 elements (Mon-Sun), 0 or 1
}

interface Message {
  role: "ai" | "user";
  text: string;
}

export default function App() {
  // --- State ---
  const [tasks, setTasks] = useState<Task[]>([
    { 
      id: 0, 
      name: "Project proposal", 
      deadline: "2 hours", 
      progress: 20, 
      urgency: "critical",
      steps: [
        "Outline key sections (15 min)", 
        "Write executive summary (20 min)", 
        "Add supporting data (30 min)", 
        "Review & format (15 min)", 
        "Send for review (5 min)"
      ], 
      color: "#ef4444",
      category: "Work",
      notes: "Make sure to emphasize the Q3 projections and address feedback from Sarah."
    },
    { 
      id: 1, 
      name: "Tax filing", 
      deadline: "Today 5pm", 
      progress: 45, 
      urgency: "critical",
      steps: [
        "Gather W-2s and 1099s", 
        "Enter income data", 
        "Claim deductions", 
        "Double-check figures", 
        "Submit electronically"
      ], 
      color: "#ef4444",
      category: "Finance",
      notes: "Need to lookup standard deductions vs itemized deductions."
    },
    { 
      id: 2, 
      name: "Interview prep", 
      deadline: "Tomorrow 10am", 
      progress: 60, 
      urgency: "high",
      steps: [
        "Research the company", 
        "Prepare STAR stories", 
        "Practice top 10 questions", 
        "Prepare questions to ask", 
        "Plan outfit and route"
      ], 
      color: "#f59e0b",
      category: "Career",
      notes: "Focus on presenting leadership skills and complex architectural decisions."
    },
    { 
      id: 3, 
      name: "Client email", 
      deadline: "4 hours", 
      progress: 10, 
      urgency: "high",
      steps: [
        "Define the email goal", 
        "Draft key points", 
        "Write the email", 
        "Review tone and clarity", 
        "Send with follow-up flag"
      ], 
      color: "#f59e0b",
      category: "Work",
      notes: "Clarify timeline expectations and keep the tone welcoming."
    },
    { 
      id: 4, 
      name: "Weekly report", 
      deadline: "Friday 5pm", 
      progress: 80, 
      urgency: "medium",
      steps: [
        "Pull metrics from dashboard", 
        "Summarize key wins", 
        "Note blockers", 
        "Write recommendations", 
        "Share with team"
      ], 
      color: "#10b981",
      category: "Work",
      notes: "Include the user feedback numbers from the recent launch."
    }
  ]);

  const [habits, setHabits] = useState<Habit[]>([
    { name: "Deep work block (2h)", done: [1, 1, 1, 1, 1, 0, 0] },
    { name: "Inbox zero",           done: [1, 1, 0, 1, 1, 1, 0] },
    { name: "Daily planning",       done: [1, 1, 1, 1, 1, 1, 0] },
    { name: "No phone first hour",  done: [0, 1, 1, 1, 0, 1, 0] },
  ]);

  const [activeTaskId, setActiveTaskId] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<"ai" | "task" | "schedule" | "habits">("ai");
  
  const [messages, setMessages] = useState<Message[]>([
    { 
      role: "ai", 
      text: "👋 **Hey!** You have 2 critical tasks due soon. **Project proposal** is due in 2 hours — want me to break it down into a 90-minute action plan?" 
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [habitInput, setHabitInput] = useState("");

  // --- Form States for Adding/Editing Task ---
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [formTaskName, setFormTaskName] = useState("");
  const [formDeadline, setFormDeadline] = useState("");
  const [formCategory, setFormCategory] = useState("Work");
  const [formUrgency, setFormUrgency] = useState<"critical" | "high" | "medium">("medium");
  const [formSteps, setFormSteps] = useState<string[]>([]);
  const [newStepText, setNewStepText] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [isGeneratingSubtasks, setIsGeneratingSubtasks] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // --- Auto-scroll Chat ---
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // --- System Prompt construction ---
  const getSystemPrompt = () => {
    const taskDetails = tasks
      .map(t => `- ${t.name} (${t.urgency.toUpperCase()}, due in ${t.deadline}, ${t.progress}% done)`)
      .join("\n");

    return `You are a sharp, concise AI productivity coach inside 'Last-Minute Life Saver'.
The user has these tasks today:
${taskDetails}

Give sharp, actionable advice in 2-4 sentences. Be direct, warm, and encouraging.
Use **bold** for emphasis on task names or key actions. Never use bullet lists — flowing sentences only.
Help the user decide what to do RIGHT NOW, not in theory.`;
  };

  // --- Send message to backend ---
  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    // Append User Message
    setMessages(prev => [...prev, { role: "user", text: textToSend }]);
    setIsThinking(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          systemPrompt: getSystemPrompt(),
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: "ai", text: data.text || "I was unable to formulate a plan. Let's try again!" }]);
    } catch (err: any) {
      console.error("Chat error:", err);
      setMessages(prev => [
        ...prev, 
        { 
          role: "ai", 
          text: `⚠️ **Oops!** I ran into an error connecting to the server: ${err.message || err}. Please try again.` 
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSendChat = () => {
    if (!inputText.trim()) return;
    sendMessage(inputText);
    setInputText("");
  };

  // --- Trigger AI prompt from other screens ---
  const triggerAICoach = (promptText: string) => {
    setActiveTab("ai");
    sendMessage(promptText);
  };

  // --- Task Detail calculations & handlers ---
  const activeTask = tasks.find(t => t.id === activeTaskId) || tasks[0];

  const handleToggleStep = (taskId: number, stepIndex: number) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const stepCount = t.steps.length;
      if (stepCount === 0) return t;
      
      const currentStepPct = ((stepIndex + 1) / stepCount) * 100;
      const isCurrentlyDone = t.progress >= currentStepPct - 5;
      
      let newProgress;
      if (isCurrentlyDone) {
        // Toggle off: set progress to the percentage of the previous step
        newProgress = Math.round((stepIndex / stepCount) * 100);
      } else {
        // Toggle on: set progress to the percentage of this step
        newProgress = Math.round(currentStepPct);
      }
      
      return { ...t, progress: newProgress };
    }));
  };

  const handleAddProgress = (taskId: number, delta: number) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      return { ...t, progress: Math.min(100, t.progress + delta) };
    }));
  };

  const generateSubtasksWithAI = async (taskName: string, deadline: string): Promise<string[]> => {
    setIsGeneratingSubtasks(true);
    try {
      const response = await fetch("/api/generate-subtasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskName, deadline }),
      });
      if (!response.ok) {
        throw new Error("Failed to generate subtasks");
      }
      const data = await response.json();
      if (data && Array.isArray(data.subtasks) && data.subtasks.length > 0) {
        return data.subtasks;
      }
      throw new Error("Invalid or empty subtasks structure returned");
    } catch (error) {
      console.error("AI Generation failed:", error);
      return [
        "Outline core objectives",
        "Draft key details and flow",
        "Refine content and double-check",
        "Finalize and present"
      ];
    } finally {
      setIsGeneratingSubtasks(false);
    }
  };

  const handleOpenForm = (mode: "add" | "edit") => {
    setFormMode(mode);
    setIsFormOpen(true);
    if (mode === "edit" && activeTask) {
      setFormTaskName(activeTask.name);
      setFormDeadline(activeTask.deadline);
      setFormCategory(activeTask.category || "Work");
      setFormUrgency(activeTask.urgency);
      setFormSteps([...activeTask.steps]);
      setFormNotes(activeTask.notes || "");
    } else {
      setFormTaskName("");
      setFormDeadline("");
      setFormCategory("Work");
      setFormUrgency("medium");
      setFormSteps([]);
      setFormNotes("");
    }
  };

  const handleSaveTask = async () => {
    if (!formTaskName.trim()) return;

    setIsSaving(true);
    let finalSteps = [...formSteps];

    // If subtasks are empty, generate them using Gemini API
    if (finalSteps.length === 0) {
      finalSteps = await generateSubtasksWithAI(formTaskName, formDeadline);
    }

    // Fallback if finalSteps is still empty
    if (finalSteps.length === 0) {
      finalSteps = [
        "Outline core objectives",
        "Draft key details and flow",
        "Refine content and double-check",
        "Finalize and present"
      ];
    }

    const urgencyColor = 
      formUrgency === "critical" ? "#ef4444" : 
      formUrgency === "high" ? "#f59e0b" : "#10b981";

    if (formMode === "add") {
      const newId = tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 0;
      const newTask: Task = {
        id: newId,
        name: formTaskName,
        deadline: formDeadline || "Today",
        progress: 0,
        urgency: formUrgency,
        steps: finalSteps,
        color: urgencyColor,
        category: formCategory,
        notes: formNotes
      };
      setTasks(prev => [...prev, newTask]);
      setActiveTaskId(newId);
    } else {
      setTasks(prev => prev.map(t => {
        if (t.id === activeTask.id) {
          return {
            ...t,
            name: formTaskName,
            deadline: formDeadline || t.deadline,
            urgency: formUrgency,
            steps: finalSteps,
            color: urgencyColor,
            category: formCategory,
            notes: formNotes
          };
        }
        return t;
      }));
    }

    setIsSaving(false);
    setIsFormOpen(false);
    setActiveTab("task");
  };

  // --- Habits handlers ---
  const handleToggleHabitDot = (habitIdx: number, dayIdx: number) => {
    setHabits(prev => prev.map((h, idx) => {
      if (idx !== habitIdx) return h;
      const newDone = [...h.done];
      newDone[dayIdx] = newDone[dayIdx] === 1 ? 0 : 1;
      return { ...h, done: newDone };
    }));
  };

  const handleAddHabit = () => {
    if (!habitInput.trim()) return;
    setHabits(prev => [...prev, { name: habitInput.trim(), done: [0, 0, 0, 0, 0, 0, 0] }]);
    setHabitInput("");
  };

  // --- Bold Formatter for Messages ---
  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} className="font-semibold text-blue-300">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  const todayDateStr = new Date().toLocaleDateString("en-US", { 
    weekday: "short", 
    month: "short", 
    day: "numeric" 
  });

  return (
    <div className="relative min-h-screen w-full bg-[#020617] font-sans antialiased text-slate-100 flex flex-col justify-center py-8 px-4 overflow-hidden">
      {/* Background Mesh Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute top-[20%] right-[10%] w-[30%] h-[40%] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-5xl mx-auto relative z-10">
        {/* Toggle Buttons inspired by image */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6 bg-slate-900/40 border border-white/5 p-4 rounded-2xl backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">Preview both modes:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              id="btn-add-new-task-toggle"
              onClick={() => handleOpenForm("add")}
              className={`px-4 py-2 text-[11px] font-bold tracking-wider uppercase border rounded-xl transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                isFormOpen && formMode === "add"
                  ? "bg-blue-500 border-blue-400 text-slate-100 shadow-lg shadow-blue-500/20 scale-[1.02]"
                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-slate-100"
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Add new task
            </button>
            <button
              id="btn-edit-existing-task-toggle"
              onClick={() => handleOpenForm("edit")}
              className={`px-4 py-2 text-[11px] font-bold tracking-wider uppercase border rounded-xl transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                isFormOpen && formMode === "edit"
                  ? "bg-blue-500 border-blue-400 text-slate-100 shadow-lg shadow-blue-500/20 scale-[1.02]"
                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-slate-100"
              }`}
            >
              <ListTodo className="w-3.5 h-3.5" /> Edit existing task
            </button>
            {isFormOpen && (
              <button
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 text-[11px] font-bold tracking-wider uppercase border border-rose-500/30 text-rose-400 bg-rose-500/5 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
              >
                Close Editor
              </button>
            )}
          </div>
        </div>

        {/* Container Card */}
        <div className="bg-white/5 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/10 shadow-2xl flex flex-col">
          
          {/* Header/Topbar */}
          <div className="bg-slate-900/40 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </div>
              <h1 className="text-xl font-display font-bold tracking-tight text-slate-100 flex items-center gap-2">
                Last-Minute Life Saver
              </h1>
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-400">
              <span className="flex items-center gap-1.5 bg-blue-500/10 px-3 py-1 rounded-full text-blue-400 font-bold text-xs border border-blue-500/30 tracking-wide uppercase">
                <Flame className="w-4 h-4 fill-blue-400/20" />
                7-day streak
              </span>
              <span className="text-slate-400 text-xs font-mono">{todayDateStr}</span>
            </div>
          </div>

          {/* Main Body */}
          <div className="flex flex-col md:flex-row min-h-[580px]">
            
            {/* Sidebar */}
            <div className="w-full md:w-64 bg-white/5 backdrop-blur-md border-b md:border-b-0 md:border-r border-white/10 p-4 space-y-4">
              
              {/* Quick Add Button */}
              <button
                id="sidebar-add-task-btn"
                onClick={() => handleOpenForm("add")}
                className="w-full bg-blue-500 hover:bg-blue-400 text-slate-100 font-bold p-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-lg active:scale-95 border border-blue-400"
              >
                <Plus className="w-4 h-4" />
                Add New Task
              </button>

              {/* Critical Section */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold tracking-widest text-rose-400 uppercase px-2">
                  Critical Priority
                </div>
                {tasks.filter(t => t.urgency === "critical").map(t => (
                  <button
                    key={t.id}
                    id={`sidebar-task-${t.id}`}
                    onClick={() => {
                      setActiveTaskId(t.id);
                      setActiveTab("task");
                      setIsFormOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 group ${
                      activeTaskId === t.id && activeTab === "task"
                        ? "bg-white/15 border-blue-500/30 shadow-lg shadow-blue-500/5"
                        : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10"
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-200 group-hover:text-slate-100 transition-colors">
                      {t.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                      Due in {t.deadline}
                    </span>
                  </button>
                ))}
              </div>

              {/* High Priority Section */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold tracking-widest text-amber-400 uppercase px-2">
                  High Priority
                </div>
                {tasks.filter(t => t.urgency === "high").map(t => (
                  <button
                    key={t.id}
                    id={`sidebar-task-${t.id}`}
                    onClick={() => {
                      setActiveTaskId(t.id);
                      setActiveTab("task");
                      setIsFormOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 group ${
                      activeTaskId === t.id && activeTab === "task"
                        ? "bg-white/15 border-blue-500/30 shadow-lg shadow-blue-500/5"
                        : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10"
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-200 group-hover:text-slate-100 transition-colors">
                      {t.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400" />
                      {t.deadline}
                    </span>
                  </button>
                ))}
              </div>

              {/* Medium Priority Section */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold tracking-widest text-emerald-400 uppercase px-2">
                  On Track
                </div>
                {tasks.filter(t => t.urgency === "medium").map(t => (
                  <button
                    key={t.id}
                    id={`sidebar-task-${t.id}`}
                    onClick={() => {
                      setActiveTaskId(t.id);
                      setActiveTab("task");
                      setIsFormOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 group ${
                      activeTaskId === t.id && activeTab === "task"
                        ? "bg-white/15 border-blue-500/30 shadow-lg shadow-blue-500/5"
                        : "bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10"
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-200 group-hover:text-slate-100 transition-colors">
                      {t.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {t.deadline}
                    </span>
                  </button>
                ))}
              </div>

            </div>

            {/* Center Display Panel */}
            <div className="flex-1 flex flex-col bg-transparent">
              
              {/* Tabs */}
              <div className="flex border-b border-white/10 bg-white/5 backdrop-blur-md overflow-x-auto">
                <button
                  id="tab-ai-btn"
                  onClick={() => {
                    setActiveTab("ai");
                    setIsFormOpen(false);
                  }}
                  className={`px-5 py-3 text-xs font-display font-semibold tracking-wider uppercase border-b-2 transition-all duration-150 whitespace-nowrap ${
                    activeTab === "ai"
                      ? "border-blue-400 text-slate-100 bg-white/10"
                      : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  AI Coach
                </button>
                <button
                  id="tab-task-btn"
                  onClick={() => {
                    setActiveTab("task");
                    setIsFormOpen(false);
                  }}
                  className={`px-5 py-3 text-xs font-display font-semibold tracking-wider uppercase border-b-2 transition-all duration-150 whitespace-nowrap ${
                    activeTab === "task"
                      ? "border-blue-400 text-slate-100 bg-white/10"
                      : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  Task Focus
                </button>
                <button
                  id="tab-schedule-btn"
                  onClick={() => {
                    setActiveTab("schedule");
                    setIsFormOpen(false);
                  }}
                  className={`px-5 py-3 text-xs font-display font-semibold tracking-wider uppercase border-b-2 transition-all duration-150 whitespace-nowrap ${
                    activeTab === "schedule"
                      ? "border-blue-400 text-slate-100 bg-white/10"
                      : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  Smart Schedule
                </button>
                <button
                  id="tab-habits-btn"
                  onClick={() => {
                    setActiveTab("habits");
                    setIsFormOpen(false);
                  }}
                  className={`px-5 py-3 text-xs font-display font-semibold tracking-wider uppercase border-b-2 transition-all duration-150 whitespace-nowrap ${
                    activeTab === "habits"
                      ? "border-blue-400 text-slate-100 bg-white/10"
                      : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  Habits & Goals
                </button>
              </div>

              {/* Panel Area */}
              <div className="flex-1 p-5 md:p-6 flex flex-col justify-between overflow-y-auto max-h-[550px]">
                
                {isFormOpen ? (
                  /* Form inspired by the attached image */
                  <div className="space-y-6">
                    {/* Form Header */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-5 h-5 rounded border border-blue-400 flex items-center justify-center text-blue-400">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                        <h2 className="text-lg font-display font-bold tracking-tight text-slate-100">
                          {formMode === "add" ? "Add task" : "Edit existing task"}
                        </h2>
                        <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                          {formMode === "add" ? "New" : "Editing"}
                        </span>
                      </div>
                      {formMode === "edit" && activeTask && (
                        <div className="text-xs text-slate-400 font-mono">
                          Modifying: <span className="text-blue-400">{activeTask.name}</span>
                        </div>
                      )}
                    </div>

                    {/* Fields */}
                    <div className="space-y-4 text-left">
                      {/* TASK NAME */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Task Name
                        </label>
                        <input
                          type="text"
                          value={formTaskName}
                          onChange={(e) => setFormTaskName(e.target.value)}
                          placeholder="What needs to get done?"
                          className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                        />
                      </div>

                      {/* DEADLINE & CATEGORY */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* DEADLINE */}
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                            Deadline
                          </label>
                          <input
                            type="text"
                            value={formDeadline}
                            onChange={(e) => setFormDeadline(e.target.value)}
                            placeholder="dd-mm-yyyy --:-- (or '2 hours', 'Today 5pm')"
                            className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                          />
                        </div>

                        {/* CATEGORY */}
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                            Category
                          </label>
                          <select
                            value={formCategory}
                            onChange={(e) => setFormCategory(e.target.value)}
                            className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors cursor-pointer"
                          >
                            <option value="Work">Work</option>
                            <option value="Personal">Personal</option>
                            <option value="Finance">Finance</option>
                            <option value="Career">Career</option>
                            <option value="Urgent">Urgent</option>
                          </select>
                        </div>
                      </div>

                      {/* URGENCY */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Urgency
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => setFormUrgency("critical")}
                            className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              formUrgency === "critical"
                                ? "bg-rose-500/10 border-rose-500 text-rose-400 shadow-lg shadow-rose-500/5"
                                : "bg-slate-950/30 border-white/5 text-slate-400 hover:bg-slate-950/50 hover:text-slate-300"
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                            Critical
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormUrgency("high")}
                            className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              formUrgency === "high"
                                ? "bg-amber-500/10 border-amber-500 text-amber-400 shadow-lg shadow-amber-500/5"
                                : "bg-slate-950/30 border-white/5 text-slate-400 hover:bg-slate-950/50 hover:text-slate-300"
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                            High
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormUrgency("medium")}
                            className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                              formUrgency === "medium"
                                ? "bg-emerald-500/10 border-emerald-500 text-emerald-400 shadow-lg shadow-emerald-500/5"
                                : "bg-slate-950/30 border-white/5 text-slate-400 hover:bg-slate-950/50 hover:text-slate-300"
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            On Track
                          </button>
                        </div>
                      </div>

                      {/* ACTION STEPS */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                            Action Steps / Subtasks
                          </label>
                          {formSteps.length === 0 && (
                            <span className="text-[10px] font-bold text-blue-400 animate-pulse bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> Gemini AI will auto-create
                            </span>
                          )}
                        </div>

                        {/* Existing added steps */}
                        {formSteps.length > 0 && (
                          <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                            {formSteps.map((step, index) => (
                              <div
                                key={index}
                                className="flex items-center justify-between bg-slate-950/40 border border-white/5 rounded-xl px-4 py-2 text-sm text-slate-300"
                              >
                                <span>{step}</span>
                                <button
                                  type="button"
                                  onClick={() => setFormSteps(prev => prev.filter((_, idx) => idx !== index))}
                                  className="text-xs text-rose-400 hover:text-rose-300 transition-colors"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Input row to add steps manually */}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newStepText}
                            onChange={(e) => setNewStepText(e.target.value)}
                            placeholder="Add a step manually..."
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                if (newStepText.trim()) {
                                  setFormSteps(prev => [...prev, newStepText.trim()]);
                                  setNewStepText("");
                                }
                              }
                            }}
                            className="flex-1 bg-slate-950/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (newStepText.trim()) {
                                setFormSteps(prev => [...prev, newStepText.trim()]);
                                setNewStepText("");
                              }
                            }}
                            className="bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                          >
                            Add step
                          </button>
                        </div>
                      </div>

                      {/* NOTES */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Notes
                        </label>
                        <textarea
                          value={formNotes}
                          onChange={(e) => setFormNotes(e.target.value)}
                          placeholder="Any context, links, or reminders..."
                          rows={3}
                          className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
                        />
                      </div>
                    </div>

                    {/* Footer buttons */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setIsFormOpen(false)}
                        className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-slate-300 hover:bg-white/5 transition-all text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveTask}
                        disabled={isSaving || isGeneratingSubtasks || !formTaskName.trim()}
                        className="px-6 py-2.5 bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-slate-100 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-lg shadow-blue-500/10 cursor-pointer active:scale-95 border border-blue-400"
                      >
                        {isSaving || isGeneratingSubtasks ? (
                          <>
                            <Brain className="w-3.5 h-3.5 animate-spin text-white" />
                            {isGeneratingSubtasks ? "Generating AI steps..." : "Saving..."}
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Save task
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* AI CHAT PANEL */}
                {activeTab === "ai" && (
                  <div className="flex-1 flex flex-col justify-between h-full space-y-4">
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin max-h-[350px]">
                      {messages.map((m, idx) => (
                        <div 
                          key={idx} 
                          className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div 
                            className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed border shadow-sm ${
                              m.role === "user"
                                ? "bg-white/10 backdrop-blur-md text-slate-100 border-white/10 rounded-tr-none shadow-xl"
                                : "bg-blue-600/10 backdrop-blur-md text-slate-100 border-blue-500/20 rounded-tl-none shadow-2xl"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 mb-1 text-[10px] font-semibold uppercase tracking-wider opacity-75">
                              {m.role === "ai" ? (
                                <>
                                  <Brain className="w-3 h-3 text-blue-400" />
                                  Productivity Coach
                                </>
                              ) : (
                                "You"
                              )}
                            </div>
                            <div className="text-slate-200">
                              {m.role === "ai" ? renderFormattedText(m.text) : m.text}
                            </div>
                          </div>
                        </div>
                      ))}
                      {isThinking && (
                        <div className="flex justify-start">
                          <div className="bg-blue-600/10 backdrop-blur-md border border-blue-500/20 rounded-2xl rounded-tl-none px-4 py-3 text-sm text-slate-400 flex items-center gap-2">
                            <Brain className="w-4 h-4 text-blue-400 animate-pulse" />
                            <span className="italic">Gemini is thinking...</span>
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Input row with Frosted Glass styling */}
                    <div className="relative mt-4">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl blur-lg pointer-events-none"></div>
                      <div className="relative flex items-center bg-slate-950/40 backdrop-blur-2xl rounded-2xl border border-white/10 p-1.5 shadow-2xl gap-2">
                        <input
                          id="chat-input"
                          type="text"
                          placeholder="Ask your AI productivity coach..."
                          value={inputText}
                          onChange={(e) => setInputText(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
                          className="bg-transparent flex-1 px-4 py-2 text-sm focus:outline-none placeholder-slate-500 text-slate-100"
                        />
                        <button
                          id="chat-send-btn"
                          onClick={handleSendChat}
                          disabled={isThinking}
                          className="px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-200 transition-colors rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg active:scale-95"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send Message
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* TASK FOCUS PANEL */}
                {activeTab === "task" && (
                  <div className="space-y-6">
                    {/* Task Card Header */}
                    <div className="bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 p-5 space-y-4 shadow-xl">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <h2 className="text-xl font-display font-semibold text-slate-100">
                            {activeTask.name}
                          </h2>
                          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            Due: {activeTask.deadline}
                          </div>
                        </div>
                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full border ${
                          activeTask.urgency === "critical" 
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20" 
                            : activeTask.urgency === "high" 
                              ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                              : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        }`}>
                          {activeTask.urgency}
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                          <span>Milestone Progress</span>
                          <span className="font-semibold text-slate-200">{activeTask.progress}%</span>
                        </div>
                        <div className="bg-slate-950/60 h-2.5 w-full rounded-full overflow-hidden border border-white/10">
                          <div 
                            className="h-full rounded-full transition-all duration-300"
                            style={{ 
                              width: `${activeTask.progress}%`, 
                              backgroundColor: activeTask.color 
                            }}
                          />
                        </div>
                      </div>

                      {/* Action Steps Header */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-400">
                          Action Steps Checklist
                        </h3>
                        <div className="space-y-2">
                          {activeTask.steps.map((step, idx) => {
                            const isDone = activeTask.progress > ((idx + 1) / activeTask.steps.length) * 100 - 5;
                            return (
                              <button
                                key={idx}
                                onClick={() => handleToggleStep(activeTask.id, idx)}
                                className="w-full text-left bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 rounded-xl p-3 flex items-center gap-3 transition-all duration-150 group"
                              >
                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                                  isDone 
                                    ? "bg-emerald-500 border-emerald-600 text-slate-950" 
                                    : "border-white/10 group-hover:border-white/20 text-transparent"
                                }`}>
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </div>
                                <span className={`text-sm text-slate-300 group-hover:text-slate-100 transition-colors ${isDone ? "line-through opacity-50" : ""}`}>
                                  {step}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Actions panel */}
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                        <button
                          onClick={() => triggerAICoach(`Give me a detailed step-by-step plan to complete: ${activeTask.name} in ${activeTask.deadline}`)}
                          className="bg-blue-650/40 hover:bg-blue-650/60 text-blue-100 border border-blue-500/30 font-semibold px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                          AI Action Plan
                        </button>
                        <button
                          onClick={() => triggerAICoach(`What should I focus on RIGHT NOW to make progress on: ${activeTask.name}?`)}
                          className="bg-white/10 hover:bg-white/15 text-slate-200 font-semibold px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-white/10 transition-all shadow-sm active:scale-95 cursor-pointer"
                        >
                          <Brain className="w-3.5 h-3.5 text-blue-400" />
                          Focus Coach
                        </button>
                        <button
                          onClick={() => handleAddProgress(activeTask.id, 20)}
                          className="bg-white/5 hover:bg-white/10 text-slate-200 font-medium px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border border-white/5 transition-all ml-auto active:scale-95 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Log +20% Progress
                        </button>
                      </div>

                    </div>
                  </div>
                )}

                {/* SMART SCHEDULE PANEL */}
                {activeTab === "schedule" && (
                  <div className="space-y-6">
                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Tasks Today</span>
                        <span className="text-2xl font-display font-bold text-slate-100">{tasks.length}</span>
                        <span className="text-xs text-rose-400">2 critical priority</span>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Focus Blocks</span>
                        <span className="text-2xl font-display font-bold text-slate-100">3 blocks</span>
                        <span className="text-xs text-slate-400">4.5 hours total</span>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Completion</span>
                        <span className="text-2xl font-display font-bold text-slate-100">
                          {Math.round((tasks.filter(t => t.progress === 100).length / tasks.length) * 100)}%
                        </span>
                        <span className="text-xs text-slate-400">
                          {tasks.filter(t => t.progress === 100).length} of {tasks.length} completed
                        </span>
                      </div>
                    </div>

                    {/* Schedule Grid */}
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
                      <div className="flex justify-between items-center border-b border-white/10 pb-3">
                        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-blue-400" />
                          AI-Suggested Focus Timeline
                        </h3>
                        <span className="text-[10px] uppercase font-bold text-slate-400 bg-white/5 px-2.5 py-0.5 rounded border border-white/10">
                          Prioritized by Urgency
                        </span>
                      </div>

                      <div className="space-y-3 font-mono">
                        {/* Fixed Block */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-20 flex-shrink-0">09:00 – 09:30</span>
                          <div className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-slate-300 flex items-center justify-between shadow-sm">
                            <span className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-sky-400" /> Team standup
                            </span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">fixed</span>
                          </div>
                        </div>

                        {/* AI Suggested Block 1 */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-20 flex-shrink-0">09:30 – 11:00</span>
                          <div className="flex-1 bg-blue-600/10 border border-blue-500/20 rounded-xl px-4 py-2.5 text-xs text-blue-300 flex items-center justify-between shadow-md">
                            <span className="flex items-center gap-1.5 font-medium">
                              <Star className="w-3.5 h-3.5 text-blue-400 fill-blue-400/20 animate-pulse" /> Project proposal · Critical
                            </span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">suggested</span>
                          </div>
                        </div>

                        {/* AI Suggested Block 2 */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-20 flex-shrink-0">11:00 – 12:00</span>
                          <div className="flex-1 bg-blue-600/10 border border-blue-500/20 rounded-xl px-4 py-2.5 text-xs text-blue-300 flex items-center justify-between shadow-md">
                            <span className="flex items-center gap-1.5 font-medium">
                              <Star className="w-3.5 h-3.5 text-blue-400 fill-blue-400/20 animate-pulse" /> Tax filing · Critical
                            </span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-400">suggested</span>
                          </div>
                        </div>

                        {/* Free Block */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-20 flex-shrink-0">12:00 – 13:00</span>
                          <div className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-slate-400 flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <Coffee className="w-3.5 h-3.5 text-emerald-400" /> Lunch &amp; Reset buffer
                            </span>
                          </div>
                        </div>

                        {/* Suggested Block 3 */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-20 flex-shrink-0">13:00 – 14:30</span>
                          <div className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-slate-300 flex items-center justify-between shadow-sm">
                            <span className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-blue-400" /> Client email + Interview prep
                            </span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">suggested</span>
                          </div>
                        </div>

                        {/* Suggested Block 4 */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500 w-20 flex-shrink-0">14:30 – 17:00</span>
                          <div className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-slate-400 flex items-center justify-between">
                            <span className="flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-emerald-400" /> Weekly report / Overflow catch-up
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => triggerAICoach("Reschedule today's tasks around a 1pm dentist appointment and give me a new optimized productivity plan")}
                        className="w-full bg-white/10 hover:bg-white/15 text-slate-200 font-semibold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all mt-4 cursor-pointer active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                        Reschedule Day with AI
                      </button>
                    </div>
                  </div>
                )}

                {/* HABITS & GOALS PANEL */}
                {activeTab === "habits" && (
                  <div className="space-y-6">
                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Current Streak</span>
                        <span className="text-2xl font-display font-bold text-blue-400 flex items-center gap-1">
                          7 days
                          <Flame className="w-5 h-5 fill-blue-500/15" />
                        </span>
                        <span className="text-xs text-slate-400">Keep up the rhythm!</span>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Completed This Week</span>
                        <span className="text-2xl font-display font-bold text-slate-100">18 check-ins</span>
                        <span className="text-xs text-slate-400">Consistent tracking</span>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg">
                        <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Personal Best</span>
                        <span className="text-2xl font-display font-bold text-emerald-400">21 days</span>
                        <span className="text-xs text-slate-400">Last achieved in April</span>
                      </div>
                    </div>

                    {/* Habit Tracker Section */}
                    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
                      <div className="flex justify-between items-center border-b border-white/10 pb-3">
                        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-blue-400" />
                          Weekly Habit Calendar
                        </h3>
                        <div className="flex gap-1 bg-white/5 p-1 rounded-lg border border-white/10 text-[10px] font-mono">
                          <span className="px-1.5 text-slate-500">M</span>
                          <span className="px-1.5 text-slate-500">T</span>
                          <span className="px-1.5 text-slate-500">W</span>
                          <span className="px-1.5 text-slate-500">T</span>
                          <span className="px-1.5 text-slate-500">F</span>
                          <span className="px-1.5 text-slate-500">S</span>
                          <span className="px-1.5 text-blue-400 font-bold">S</span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {habits.map((h, habitIdx) => (
                          <div key={habitIdx} className="flex items-center justify-between gap-4 py-1.5 border-b border-white/5 last:border-0">
                            <span className="text-sm font-medium text-slate-300">{h.name}</span>
                            <div className="flex gap-2">
                              {h.done.map((doneVal, dayIdx) => (
                                <button
                                  key={dayIdx}
                                  onClick={() => handleToggleHabitDot(habitIdx, dayIdx)}
                                  className={`w-6 h-6 rounded-full border transition-all duration-150 flex items-center justify-center cursor-pointer ${
                                    doneVal === 1
                                      ? "bg-blue-500 border-blue-400 text-slate-100 shadow-md shadow-blue-500/20"
                                      : dayIdx === 6
                                        ? "border-purple-400 hover:border-purple-300 bg-purple-500/10 text-transparent"
                                        : "border-white/10 hover:border-white/20 text-transparent bg-white/5"
                                  }`}
                                  title={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][dayIdx]}
                                >
                                  {doneVal === 1 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Add Habit Row */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add a new custom habit... (e.g., Read for 20 minutes)"
                        value={habitInput}
                        onChange={(e) => setHabitInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAddHabit()}
                        className="flex-1 bg-slate-950/40 border border-white/10 rounded-xl px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-white/25 transition-colors"
                      />
                      <button
                        onClick={handleAddHabit}
                        className="bg-white text-slate-900 hover:bg-slate-200 font-semibold px-4 py-2 rounded-xl text-sm flex items-center gap-1 transition-all active:scale-95"
                      >
                        <Plus className="w-4 h-4" /> Add
                      </button>
                    </div>

                    <button
                      onClick={() => triggerAICoach("Suggest 5 daily habits that help reduce last-minute deadline stress and improve productivity")}
                      className="w-full bg-white/10 hover:bg-white/15 text-slate-200 font-semibold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all cursor-pointer"
                    >
                      <Brain className="w-3.5 h-3.5 text-blue-400" />
                      Get AI Habit Suggestions
                    </button>
                  </div>
                )}
              </>
            )}

              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
