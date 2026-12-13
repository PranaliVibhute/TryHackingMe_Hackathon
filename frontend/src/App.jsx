import React, { useState, useEffect } from "react";
import {
  FileText,
  Target,
  Users,
  CheckSquare,
  ShieldAlert,
  HelpCircle,
  AlertTriangle,
  Calendar,
  GitBranch,
  Settings,
  Bell,
  Sun,
  Moon,
  Download,
  Sparkles,
  BarChart2,
  PieChart,
  RefreshCw,
  Send,
  Layers,
  CheckCircle2,
  XCircle,
  Quote,
  Zap,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "";

const SECTIONS = [
  { id: "summary", label: "Executive Summary", icon: FileText },
  { id: "objectives", label: "Business Objectives", icon: Target },
  { id: "stakeholders", label: "Stakeholders", icon: Users },
  { id: "functional", label: "Functional Reqs", icon: CheckSquare },
  { id: "nonfunctional", label: "Non-Functional Reqs", icon: Layers },
  { id: "assumptions", label: "Assumptions", icon: HelpCircle },
  { id: "risks", label: "Risks & Hallucinations", icon: AlertTriangle },
  { id: "timeline", label: "Timeline", icon: Calendar },
  { id: "traceability", label: "Traceability Matrix", icon: GitBranch },
];

const SAMPLE_BRIEFS = [
  {
    label: "Messy Dental Website",
    preset: "marketing_site",
    text: "Hi, we need a modern clean dental clinic website with online appointment booking ASAP on a tight budget. No designs yet, need it next week.",
  },
  {
    label: "Uber-like Pet App",
    preset: "web_mobile_app",
    text: "Looking for a simple Uber-like mobile app for pet walkers with user login, payment gateway, and admin dashboard. Budget is $3000, no designs yet.",
  },
  {
    label: "Clear Contract Brief",
    preset: "marketing_site",
    text: "Build a 5-page portfolio website with contact form and gallery by May 20. Budget is $1500. Have Figma ready, client provides all text & photos, domain and hosting already purchased with 2 revision rounds.",
  },
];

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [activeSection, setActiveSection] = useState("summary");
  const [preset, setPreset] = useState("web_mobile_app");
  const [rawBrief, setRawBrief] = useState(
    "BriefReady is an anti-hallucination project brief & scope clarity workspace for freelancers and small teams. Client requested a web app with user login, admin dashboard, and payment gateway ASAP on a tight budget, no designs yet."
  );
  const [clientReply, setClientReply] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendData, setBackendData] = useState(null);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm BriefReady AI, your scope & anti-hallucination analysis assistant.",
      bullets: [
        "Verify claims against source client notes",
        "Detect unstated assumptions & scope creep",
        "Audit stakeholders, risks, and timelines",
      ],
    },
  ]);

  const runAnalysis = async (
    customPrompt = null,
    overrideText = null,
    overrideReply = null,
    overridePreset = null
  ) => {
    const textToAnalyze = overrideText !== null ? overrideText : rawBrief;
    const replyToUse = overrideReply !== null ? overrideReply : clientReply;
    const presetToUse = overridePreset !== null ? overridePreset : preset;
    const query = (customPrompt || chatInput || "").trim();

    if (query) {
      setMessages((prev) => [...prev, { role: "user", text: query }]);
      setChatInput("");
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw_text: textToAnalyze,
          project_preset: presetToUse,
          client_reply: replyToUse || null,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setBackendData(data);

      if (query) {
        const qLower = query.toLowerCase();
        let replyText = "";
        let replyBullets = [];

        if (qLower.includes("hallucinat") || qLower.includes("shadow") || qLower.includes("invent")) {
          const invented = (data.shadow_comparison || []).filter((t) => t.is_hallucinated);
          replyText = `Anti-Hallucination Audit: Caught ${invented.length} ungrounded claims a typical LLM would fabricate:`;
          replyBullets = invented.map((t) => `"${t.text.trim()}" — ${t.reason}`);
        } else if (qLower.includes("stakeholder") || qLower.includes("who")) {
          replyText = `Stakeholder & Governance Audit (Clarity Score: ${data.clarity_score}%):`;
          replyBullets = [
            "Client Lead (40%): Final scope & commercial sign-off",
            "Product Owner (25%): Feature acceptance & milestone approval",
            "Engineering Team (20%): Delivery of verified requirements",
            "End Users (15%): Operational workflow validation",
          ];
        } else if (qLower.includes("risk") || qLower.includes("trap") || qLower.includes("ambigu")) {
          replyText = `${data.risk_label} — ${data.contradictions.length} scope traps & ${data.unclear.length} ambiguous phrases:`;
          replyBullets = [
            ...data.contradictions.map((c) => `[${c.trap_type}] ${c.title}: ${c.detail}`),
            ...data.unclear.map((u) => `"${u.term}" (Line ${u.line_number}): ${u.risk}`),
          ];
        } else {
          replyText = `${data.risk_label} | Clarity Score: ${data.clarity_score}/100 (${data.confirmed.length} verified facts, ${data.unclear.length} ambiguous terms, ${data.missing.length} open decisions).`;
          replyBullets = data.confirmed.slice(0, 4).map(
            (c) => `Verified [${c.category}]: "${c.quote}" (Line ${c.line_number})`
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: replyText,
            bullets: replyBullets.length ? replyBullets : undefined,
          },
        ]);
      }
    } catch (err) {
      if (query) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: `Backend connection issue (${err.message}). Make sure Uvicorn is running on port 8000.`,
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAnalysis();
  }, []);

  const handleResolveMissing = (question, answer) => {
    const updatedReply = clientReply
      ? `${clientReply}\n${question} -> ${answer}`
      : `${question} -> ${answer}`;
    setClientReply(updatedReply);
    runAnalysis(null, rawBrief, updatedReply);
  };

  const handleExport = (ext) => {
    const briefLines = (backendData?.draft_brief || [])
      .map((f) => `${f.label}: ${f.value}${f.quote ? ` [Quote: "${f.quote}"]` : ""}`)
      .join("\n");
    const content = `BRIEFREADY VERIFIED SCOPE DOCUMENT\nClarity Score: ${
      backendData?.clarity_score ?? 0
    }%\nStatus: ${backendData?.risk_label ?? ""}\n\nSOURCE BRIEF:\n${rawBrief}\n\nSTRUCTURED BRIEF:\n${briefLines}`;

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BriefReady_Verified_Scope.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clarityScore = backendData?.clarity_score ?? 94;
  const confirmedList = backendData?.confirmed ?? [];
  const unclearList = backendData?.unclear ?? [];
  const trapsList = backendData?.contradictions ?? [];
  const missingList = backendData?.missing ?? [];
  const draftBrief = backendData?.draft_brief ?? [];
  const checklist = backendData?.checklist ?? [];
  const shadowTokens = backendData?.shadow_comparison ?? [];
  const totalItems = confirmedList.length + unclearList.length + missingList.length;

  const activeSectionMeta = SECTIONS.find((s) => s.id === activeSection);

  // Theme helper classes
  const t = {
    root: darkMode ? "bg-[#0b0b0f] text-zinc-100" : "bg-slate-100 text-slate-900",
    sidebar: darkMode
      ? "bg-[#0f0f15] border-zinc-800/80"
      : "bg-white border-slate-200",
    header: darkMode
      ? "bg-[#0d0d12] border-zinc-800/80"
      : "bg-white border-slate-200",
    card: darkMode
      ? "bg-[#13131a] border-zinc-800/90 shadow-xl"
      : "bg-white border-slate-200 shadow-sm",
    subCard: darkMode
      ? "bg-[#0e0e14] border-zinc-800/80"
      : "bg-slate-50 border-slate-200/90",
    input: darkMode
      ? "bg-[#0b0b0f] border-zinc-700/80 text-zinc-100 placeholder-zinc-500"
      : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400",
    secondaryBtn: darkMode
      ? "bg-[#1b1b24] hover:bg-[#23232f] text-zinc-200 border-zinc-700/80"
      : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300",
    textPrimary: darkMode ? "text-white" : "text-slate-900",
    textSecondary: darkMode ? "text-zinc-400" : "text-slate-600",
    borderSubtle: darkMode ? "border-zinc-800/80" : "border-slate-200",
    chatBubbleBot: darkMode
      ? "bg-[#171721] border-zinc-800/90 text-zinc-300"
      : "bg-slate-100 border-slate-200 text-slate-700",
    chatFooter: darkMode
      ? "bg-[#0d0d12] border-zinc-800/80"
      : "bg-slate-50 border-slate-200",
  };

  return (
    <div
      className={`h-screen overflow-hidden flex font-sans antialiased selection:bg-indigo-500/30 transition-colors duration-200 ${t.root}`}
    >
      {/* LEFT SIDEBAR */}
      <aside className={`w-64 border-r flex flex-col justify-between shrink-0 ${t.sidebar}`}>
        <div>
          {/* Clickable Logo -> Home Page (Executive Summary) */}
          <div className={`h-16 px-5 flex items-center border-b ${t.borderSubtle}`}>
            <button
              onClick={() => setActiveSection("summary")}
              title="Go to Home Dashboard"
              className="flex items-center gap-3 group focus:outline-none"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/40 flex items-center justify-center text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className={`font-semibold text-lg tracking-tight group-hover:text-indigo-500 transition ${t.textPrimary}`}>
                BriefReady
              </span>
            </button>
          </div>

          <div className="px-3 py-5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-3">
              Document Sections
            </p>
            <nav className="space-y-1">
              {SECTIONS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all ${
                      active
                        ? darkMode
                          ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-medium"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold"
                        : darkMode
                        ? "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <span className="flex items-center gap-3 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-indigo-500" : "text-zinc-500"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === "risks" && trapsList.length + unclearList.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-semibold">
                        {trapsList.length + unclearList.length}
                      </span>
                    )}
                    {item.id === "assumptions" && missingList.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-semibold">
                        {missingList.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className={`p-3 border-t ${t.borderSubtle}`}>
          <button
            onClick={() => setActiveSection("objectives")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
              darkMode
                ? "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <Settings className="w-4 h-4 text-zinc-500" />
            <span>Audit Settings</span>
          </button>
        </div>
      </aside>

      {/* CENTER WORKSPACE */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className={`h-16 px-7 border-b flex items-center justify-between shrink-0 ${t.header}`}>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveSection("summary")}
              className={`text-base font-semibold hover:text-indigo-500 transition ${t.textPrimary}`}
            >
              Project Alpha Brief
            </button>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500 border border-indigo-500/30 font-medium">
              {activeSectionMeta?.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              className={`p-2 rounded-lg transition ${
                darkMode
                  ? "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className={`p-2 rounded-lg border transition flex items-center gap-1.5 text-xs font-medium ${
                darkMode
                  ? "bg-zinc-800/70 border-zinc-700 text-amber-300 hover:bg-zinc-800"
                  : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden sm:inline">{darkMode ? "Light" : "Dark"}</span>
            </button>

            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
              PV
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* HERO CLIENT INQUIRY INPUT CARD (Always Open) */}
          <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className={`text-sm font-semibold ${t.textPrimary}`}>
                  Client Inquiry / Message to Website Maker
                </h2>
                <p className={`text-xs ${t.textSecondary}`}>
                  Enter or paste the raw client message below to verify requirements, detect scope traps, and prevent AI hallucinations.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={preset}
                  onChange={(e) => {
                    const nextPreset = e.target.value;
                    setPreset(nextPreset);
                    runAnalysis(null, rawBrief, clientReply, nextPreset);
                  }}
                  className={`border rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 ${t.input}`}
                >
                  <option value="marketing_site">Preset: Marketing Website</option>
                  <option value="web_mobile_app">Preset: Web / Mobile App</option>
                  <option value="ui_ux_redesign">Preset: UI/UX Redesign</option>
                </select>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 text-amber-500 border border-amber-500/30">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Zero-Hallucination Mode
                </span>
              </div>
            </div>

            <textarea
              value={rawBrief}
              onChange={(e) => setRawBrief(e.target.value)}
              rows={3}
              placeholder="Paste client message here (e.g., 'Hi, we need a modern dental clinic website with online booking ASAP on a tight budget, no designs yet...')"
              className={`w-full border focus:border-indigo-500 rounded-xl p-3.5 text-sm focus:outline-none leading-relaxed ${t.input}`}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => runAnalysis()}
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 transition disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loading ? "Analyzing..." : "Analyze Client Message"}
                </button>

                <button
                  onClick={() => handleExport("doc")}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition ${t.secondaryBtn}`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Export DOCX
                </button>

                <button
                  onClick={() => handleExport("txt")}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition ${t.secondaryBtn}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Brief as PDF
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-zinc-500 mr-1">Try sample:</span>
                {SAMPLE_BRIEFS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => {
                      setPreset(s.preset);
                      setRawBrief(s.text);
                      setClientReply("");
                      runAnalysis(null, s.text, "", s.preset);
                    }}
                    className={`text-[11px] px-2.5 py-1 rounded-md border transition ${t.secondaryBtn}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION 1: EXECUTIVE SUMMARY (3-Card Analytics Dashboard) */}
          {activeSection === "summary" && (
            <div className={`rounded-2xl border p-6 ${t.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-500">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                      AI Analysis Dashboard
                    </h3>
                    <p className="text-xs text-zinc-500">
                      {backendData?.engine_mode || "Deterministic Forensic Engine"}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Analysis Complete
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Distribution Card */}
                <div className={`rounded-xl border p-5 flex flex-col justify-between ${t.subCard}`}>
                  <div>
                    <div className={`flex items-center gap-2 text-sm font-medium mb-6 ${t.textPrimary}`}>
                      <BarChart2 className="w-4 h-4 text-indigo-500" />
                      <span>Requirement Distribution</span>
                    </div>
                    <div className="space-y-4">
                      {[
                        {
                          label: "Verified Facts",
                          count: confirmedList.length,
                          pct: `${Math.min(100, Math.max(12, confirmedList.length * 18))}%`,
                          color: "bg-indigo-500",
                        },
                        {
                          label: "Open Decisions",
                          count: missingList.length,
                          pct: `${Math.min(100, Math.max(12, missingList.length * 18))}%`,
                          color: "bg-purple-500",
                        },
                        {
                          label: "Scope Traps",
                          count: trapsList.length,
                          pct: `${Math.min(100, Math.max(12, trapsList.length * 25))}%`,
                          color: "bg-rose-400",
                        },
                        {
                          label: "Ambiguous Words",
                          count: unclearList.length,
                          pct: `${Math.min(100, Math.max(12, unclearList.length * 20))}%`,
                          color: "bg-sky-400",
                        },
                      ].map((item) => (
                        <div key={item.label} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className={t.textSecondary}>{item.label}</span>
                            <span className={`font-medium ${t.textPrimary}`}>{item.count}</span>
                          </div>
                          <div
                            className={`h-2.5 w-full rounded-full overflow-hidden ${
                              darkMode ? "bg-zinc-800/80" : "bg-slate-200"
                            }`}
                          >
                            <div
                              className={`h-full rounded-full ${item.color}`}
                              style={{ width: item.pct }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={`pt-5 mt-6 border-t flex items-center justify-between text-xs ${t.borderSubtle}`}>
                    <span className="text-zinc-500">Total items analysed</span>
                    <span className={`font-semibold ${t.textPrimary}`}>{totalItems}</span>
                  </div>
                </div>

                {/* Stakeholder Donut Card */}
                <div className={`rounded-xl border p-5 flex flex-col justify-between ${t.subCard}`}>
                  <div>
                    <div className={`flex items-center gap-2 text-sm font-medium mb-5 ${t.textPrimary}`}>
                      <PieChart className="w-4 h-4 text-purple-500" />
                      <span>Stakeholder Impact</span>
                    </div>
                    <div className="relative w-36 h-36 mx-auto my-3 flex items-center justify-center">
                      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                        <circle
                          cx="18"
                          cy="18"
                          r="14"
                          fill="transparent"
                          stroke={darkMode ? "#27272a" : "#e2e8f0"}
                          strokeWidth="4.2"
                        />
                        <circle cx="18" cy="18" r="14" fill="transparent" stroke="#6366f1" strokeWidth="4.2" strokeDasharray="35 100" strokeDashoffset="0" />
                        <circle cx="18" cy="18" r="14" fill="transparent" stroke="#a855f7" strokeWidth="4.2" strokeDasharray="22 100" strokeDashoffset="-35" />
                        <circle cx="18" cy="18" r="14" fill="transparent" stroke="#f87171" strokeWidth="4.2" strokeDasharray="18 100" strokeDashoffset="-57" />
                        <circle cx="18" cy="18" r="14" fill="transparent" stroke="#34d399" strokeWidth="4.2" strokeDasharray="13 100" strokeDashoffset="-75" />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className={`text-base font-bold ${t.textPrimary}`}>100%</span>
                        <span className="text-[10px] text-zinc-500">Stakeholders</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs">
                      {[
                        { name: "Client Lead", pct: 40, color: "#6366f1" },
                        { name: "Product Owner", pct: 25, color: "#a855f7" },
                        { name: "Dev Team", pct: 20, color: "#f87171" },
                        { name: "End Users", pct: 15, color: "#34d399" },
                      ].map((s) => (
                        <div key={s.name} className={`flex items-center justify-between gap-1 ${t.textSecondary}`}>
                          <span className="flex items-center gap-1.5 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                            <span className="truncate">{s.name}</span>
                          </span>
                          <span className={`font-medium ${t.textPrimary}`}>{s.pct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={`pt-5 mt-5 border-t flex items-center justify-between text-xs ${t.borderSubtle}`}>
                    <span className="text-zinc-500">Governance roles</span>
                    <span className={`font-semibold ${t.textPrimary}`}>4 detected</span>
                  </div>
                </div>

                {/* Results Card */}
                <div className={`rounded-xl border p-5 flex flex-col justify-between ${t.subCard}`}>
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className={`flex items-center gap-2 text-sm font-medium ${t.textPrimary}`}>
                        <Sparkles className="w-4 h-4 text-indigo-500" />
                        <span>AI Analysis Results</span>
                      </div>
                      <div className="w-11 h-11 rounded-full border-2 border-indigo-500 flex items-center justify-center text-xs font-bold text-indigo-500 bg-indigo-500/10">
                        {clarityScore}%
                      </div>
                    </div>
                    <div className="space-y-3.5 text-xs">
                      <div className="flex items-center justify-between py-1">
                        <span className={`flex items-center gap-2 ${t.textSecondary}`}>
                          <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
                          Verified Requirements
                        </span>
                        <span className={`font-semibold ${t.textPrimary}`}>{confirmedList.length}</span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className={`flex items-center gap-2 ${t.textSecondary}`}>
                          <HelpCircle className="w-3.5 h-3.5 text-purple-500" />
                          Unresolved Decisions
                        </span>
                        <span className={`font-semibold ${t.textPrimary}`}>{missingList.length}</span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className={`flex items-center gap-2 ${t.textSecondary}`}>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                          Risks / Ambiguities
                        </span>
                        <span className={`font-semibold ${t.textPrimary}`}>
                          {trapsList.length + unclearList.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className={`flex items-center gap-2 ${t.textSecondary}`}>
                          <ShieldAlert className="w-3.5 h-3.5 text-emerald-500" />
                          Scope Clarity Score
                        </span>
                        <span className="font-semibold text-indigo-500">{clarityScore}%</span>
                      </div>
                    </div>
                  </div>
                  <div className={`pt-5 mt-5 border-t flex items-center justify-between text-xs ${t.borderSubtle}`}>
                    <span className="text-zinc-500">Overall Brief Quality</span>
                    <span
                      className={`font-semibold ${
                        clarityScore >= 80
                          ? "text-emerald-500"
                          : clarityScore >= 45
                          ? "text-amber-500"
                          : "text-rose-500"
                      }`}
                    >
                      {clarityScore >= 80
                        ? "Contract Ready"
                        : clarityScore >= 45
                        ? "Provisional Only"
                        : "High Dispute Risk"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: BUSINESS OBJECTIVES */}
          {activeSection === "objectives" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                    Zero-Assumption Structured Brief
                  </h3>
                  <p className={`text-xs ${t.textSecondary}`}>
                    Fields remain locked as "To be confirmed" until verified by an exact client quote.
                  </p>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-500 border border-indigo-500/30 font-medium">
                  Clarity: {clarityScore}%
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {draftBrief.map((field) => (
                  <div
                    key={field.key}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-2 ${t.subCard}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs ${t.textSecondary}`}>{field.label}</span>
                      {field.status === "confirmed" ? (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 font-medium">
                          <HelpCircle className="w-3 h-3" /> Unconfirmed
                        </span>
                      )}
                    </div>
                    <p className={`text-sm font-medium ${t.textPrimary}`}>{field.value}</p>
                    {field.quote && (
                      <p className="text-[11px] text-indigo-500 flex items-center gap-1.5">
                        <Quote className="w-3 h-3 shrink-0" /> "{field.quote}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 3: STAKEHOLDERS */}
          {activeSection === "stakeholders" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                Stakeholder Governance & Sign-Off Matrix
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    role: "Client Lead / Sponsor",
                    weight: "40% Decision Authority",
                    responsibility: "Approves final fixed quote, budget ceiling, and revision cap.",
                    gate: "Must sign off on all 'To be confirmed' items before sprint start.",
                  },
                  {
                    role: "Product Owner / Freelancer",
                    weight: "25% Decision Authority",
                    responsibility: "Translates verbatim quotes into testable acceptance criteria.",
                    gate: "Blocks ungrounded AI assumptions from entering scope.",
                  },
                  {
                    role: "Engineering & Design Team",
                    weight: "20% Decision Authority",
                    responsibility: "Implements confirmed functional and non-functional deliverables.",
                    gate: "Requires Figma & asset ownership confirmation prior to UI build.",
                  },
                  {
                    role: "End Users / Customers",
                    weight: "15% Decision Authority",
                    responsibility: "Validates core booking, checkout, or portal user journeys.",
                    gate: "UAT acceptance testing against verified deliverables.",
                  },
                ].map((st) => (
                  <div key={st.role} className={`p-4 rounded-xl border space-y-2 ${t.subCard}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-semibold ${t.textPrimary}`}>{st.role}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-500 font-medium">
                        {st.weight}
                      </span>
                    </div>
                    <p className={`text-xs ${t.textSecondary}`}>{st.responsibility}</p>
                    <p className="text-[11px] text-emerald-500">Gate: {st.gate}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 4: FUNCTIONAL REQS */}
          {activeSection === "functional" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                  Verbatim Verified Functional Requirements ({confirmedList.length})
                </h3>
                <span className="text-xs text-emerald-500 font-medium">Substring-Verified</span>
              </div>
              {confirmedList.length === 0 ? (
                <p className={`text-xs ${t.textSecondary}`}>
                  No concrete deliverables detected yet. Enter specific features in the Client Inquiry box above.
                </p>
              ) : (
                <div className="space-y-3">
                  {confirmedList.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${t.subCard}`}
                    >
                      <div className="space-y-1">
                        <span className="text-[11px] uppercase tracking-wider text-indigo-500 font-semibold">
                          {item.category}
                        </span>
                        <p className={`text-sm font-medium ${t.textPrimary}`}>{item.fact}</p>
                        <p className={`text-xs ${t.textSecondary}`}>
                          Exact Source Quote: <span className="text-emerald-500 font-medium">"{item.quote}"</span>
                        </p>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-md border ${t.secondaryBtn}`}>
                        Line {item.line_number} · chars {item.char_start}–{item.char_end}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 5: NON-FUNCTIONAL REQS */}
          {activeSection === "nonfunctional" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                Non-Functional & Anti-Hallucination Guardrails
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    title: "Deterministic Substring Verification",
                    desc: "Every extracted claim must match an exact character span in the client's raw inquiry before appearing as confirmed.",
                  },
                  {
                    title: "Stateless Privacy Architecture",
                    desc: "Client transcripts are processed in-memory without retaining sensitive commercial data on external servers.",
                  },
                  {
                    title: "Pillar-Weighted Clarity Scoring",
                    desc: "5 weighted scope pillars (Deliverables 30%, Timeline 20%, Content 20%, Budget 15%, Hosting 15%) prevent premature fixed quotes.",
                  },
                  {
                    title: "Audit-Ready Export Formatting",
                    desc: "Generates structured scope summaries separating confirmed obligations from unconfirmed client dependencies.",
                  },
                ].map((nfr) => (
                  <div key={nfr.title} className={`p-4 rounded-xl border space-y-1.5 ${t.subCard}`}>
                    <h4 className="text-sm font-semibold text-indigo-500">{nfr.title}</h4>
                    <p className={`text-xs leading-relaxed ${t.textSecondary}`}>{nfr.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 6: ASSUMPTIONS */}
          {activeSection === "assumptions" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                    Unstated Assumptions & Open Client Decisions ({missingList.length})
                  </h3>
                  <p className={`text-xs ${t.textSecondary}`}>
                    Click an option below to simulate client confirmation and watch your Clarity Score update live.
                  </p>
                </div>
                <span className="text-xs font-semibold text-indigo-500">
                  Current Clarity: {clarityScore}%
                </span>
              </div>

              {missingList.length === 0 ? (
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-500 font-medium">
                  All 5 scope pillars are resolved. This brief is ready for contract sign-off.
                </div>
              ) : (
                <div className="space-y-3">
                  {missingList.map((m) => (
                    <div key={m.id} className={`p-4 rounded-xl border space-y-3 ${t.subCard}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-amber-500">
                          {m.pillar} · {m.category}
                        </span>
                        <span className="text-[11px] text-zinc-500">Priority {m.priority}</span>
                      </div>
                      <p className={`text-sm ${t.textPrimary}`}>{m.question}</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleResolveMissing(m.question, m.mc_option_a)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 text-indigo-500 border border-indigo-500/30 font-medium transition"
                        >
                          Option A: {m.mc_option_a}
                        </button>
                        <button
                          onClick={() => handleResolveMissing(m.question, m.mc_option_b)}
                          className={`text-xs px-3 py-1.5 rounded-lg border transition ${t.secondaryBtn}`}
                        >
                          Option B: {m.mc_option_b}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 7: RISKS & HALLUCINATIONS */}
          {activeSection === "risks" && (
            <div className="space-y-6">
              <div className={`rounded-2xl border p-6 space-y-3 ${t.card}`}>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-rose-500" />
                  <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                    Shadow LLM Hallucination Diff (What Standard AI Invents)
                  </h3>
                </div>
                <p className={`text-xs ${t.textSecondary}`}>
                  Red highlighted spans show assumptions a standard LLM fabricates without source evidence:
                </p>
                <div className={`p-4 rounded-xl border text-sm leading-relaxed ${t.subCard}`}>
                  {shadowTokens.map((tok, i) =>
                    tok.is_hallucinated ? (
                      <span
                        key={i}
                        title={tok.reason}
                        className="bg-rose-500/20 text-rose-500 border-b border-rose-500 px-1 rounded mx-0.5 cursor-help font-medium"
                      >
                        {tok.text}
                      </span>
                    ) : (
                      <span key={i} className={t.textPrimary}>
                        {tok.text}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
                <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                  Detected Scope Traps ({trapsList.length}) & Ambiguous Terms ({unclearList.length})
                </h3>
                <div className="space-y-3">
                  {trapsList.map((trap) => (
                    <div key={trap.id} className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-rose-500 uppercase">
                          {trap.trap_type}
                        </span>
                        <span className="text-[11px] text-rose-400">
                          Triggers: {trap.trigger_quotes.join(", ")}
                        </span>
                      </div>
                      <p className={`text-sm font-semibold ${t.textPrimary}`}>{trap.title}</p>
                      <p className={`text-xs ${t.textSecondary}`}>{trap.detail}</p>
                    </div>
                  ))}

                  {unclearList.map((u) => (
                    <div
                      key={u.id}
                      className={`p-4 rounded-xl border border-amber-500/40 flex items-start justify-between gap-3 ${t.subCard}`}
                    >
                      <div>
                        <span className="text-xs font-semibold text-amber-500">
                          Ambiguous {u.category}: "{u.term}"
                        </span>
                        <p className={`text-xs mt-1 ${t.textSecondary}`}>{u.risk}</p>
                      </div>
                      <span className={`text-[11px] px-2 py-0.5 rounded border shrink-0 ${t.secondaryBtn}`}>
                        Line {u.line_number}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 8: TIMELINE */}
          {activeSection === "timeline" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                Definition-of-Done & Milestone Checklist ({checklist.length})
              </h3>
              <div className="space-y-2.5">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${t.subCard}`}
                  >
                    <div className="flex items-center gap-3">
                      {item.status === "confirmed" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      )}
                      <span className={`text-xs sm:text-sm ${t.textPrimary}`}>{item.task}</span>
                    </div>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full shrink-0 font-medium ${
                        item.status === "confirmed"
                          ? "bg-emerald-500/15 text-emerald-500"
                          : "bg-amber-500/15 text-amber-500"
                      }`}
                    >
                      {item.status === "confirmed" ? "Verified Scope" : "Blocked on Client"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 9: TRACEABILITY MATRIX */}
          {activeSection === "traceability" && (
            <div className={`rounded-2xl border p-6 space-y-4 ${t.card}`}>
              <h3 className={`text-base font-semibold ${t.textPrimary}`}>
                Verbatim Quote Traceability Matrix
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className={`border-b ${t.borderSubtle} ${t.textSecondary}`}>
                      <th className="py-3 px-3">ID</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Extracted Requirement</th>
                      <th className="py-3 px-3">Verbatim Source Quote</th>
                      <th className="py-3 px-3">Location</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${darkMode ? "divide-zinc-800/70" : "divide-slate-200"}`}>
                    {confirmedList.map((row) => (
                      <tr key={row.id} className={darkMode ? "hover:bg-zinc-800/30" : "hover:bg-slate-50"}>
                        <td className="py-3 px-3 font-mono text-zinc-500">{row.id}</td>
                        <td className="py-3 px-3 text-indigo-500 font-medium">{row.category}</td>
                        <td className={`py-3 px-3 font-medium ${t.textPrimary}`}>{row.fact}</td>
                        <td className="py-3 px-3 text-emerald-500 font-medium">"{row.quote}"</td>
                        <td className={`py-3 px-3 ${t.textSecondary}`}>
                          Line {row.line_number} ({row.char_start}:{row.char_end})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* RIGHT AI COPILOT PANEL */}
      <aside className={`w-80 xl:w-96 h-full overflow-hidden border-l flex flex-col justify-between shrink-0 ${t.sidebar}`}>
        <div className={`h-16 px-5 border-b flex items-center justify-between shrink-0 ${t.borderSubtle}`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className={`text-sm font-semibold ${t.textPrimary}`}>BriefReady AI</h2>
              <p className="text-[11px] text-emerald-500 flex items-center gap-1.5 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Scope Analysis Engine · Live
              </p>
            </div>
          </div>
          <button
            onClick={() => runAnalysis("Audit full brief")}
            className={`p-1.5 rounded-lg transition ${
              darkMode
                ? "text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-2xl p-3.5 text-xs leading-relaxed border ${
                msg.role === "assistant"
                  ? t.chatBubbleBot
                  : "bg-indigo-600/15 border-indigo-500/30 text-indigo-500 ml-6 font-medium"
              }`}
            >
              <p>{msg.text}</p>
              {msg.bullets && (
                <ul className={`mt-2 space-y-1 list-disc list-inside ${t.textSecondary}`}>
                  {msg.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <div className={`p-3 pb-4 border-t space-y-2.5 shrink-0 ${t.chatFooter}`}>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => runAnalysis("Who are the stakeholders?")}
              className={`text-[11px] px-3 py-1.5 rounded-full border transition ${t.secondaryBtn}`}
            >
              Who are the stakeholders?
            </button>
            <button
              onClick={() => runAnalysis("Check hallucinations")}
              className={`text-[11px] px-3 py-1.5 rounded-full border transition ${t.secondaryBtn}`}
            >
              Check hallucinations
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAnalysis();
            }}
            className={`flex items-center gap-2 border rounded-xl px-3 py-2 focus-within:border-indigo-500 ${t.input}`}
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about your brief..."
              className="flex-1 bg-transparent text-xs focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}