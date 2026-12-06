import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import ReactFlow, { Background, useNodesState, useEdgesState, addEdge } from "reactflow";
import "reactflow/dist/style.css";
import { useWorkbenchTheme } from "./workbench/ThemeProvider";

import { T, GLOBAL_CSS } from "./constants";
import { GRID_X, GRID_Y, MAX_COLS } from "./constants";
import { API_BASE, OFFLINE_MODE, supabase } from "./config";

import { nextFreeIndex, detectLoops, stripNodeForSave } from "./utils";
import { serializeGraph, sourceFingerprint } from "./workbench/graphSerialization.mjs";
import useGraphController from "./workbench/useGraphController";
import useArtifactController from "./workbench/useArtifactController";
import { GRID, findFreePosition, snapPoint } from "./workbench/placement.mjs";
import { copySelection, pasteClipboard } from "./workbench/clipboard.mjs";
import { resolveShortcut } from "./workbench/shortcuts.mjs";
import SelectionInspector from "./workbench/SelectionInspector";
import GeneratedCodeDocument from "./workbench/GeneratedCodeDocument";
import ProjectSettingsDocument from "./workbench/ProjectSettingsDocument";
import { createDocumentState, openDocument, closeDocument, resetDocuments, documentEmptyState } from "./workbench/documents.mjs";
import { applyInspectorEdit, findInvalidConnections } from "./workbench/inspectorFields.mjs";
import {
  loadPortContract,
  resolveWidth as pcResolveWidth,
  requiredInputs as pcRequiredInputs,
  validHandles as pcValidHandles,
  canonical as pcCanonical,
} from "./portContract";
import { COMPONENTS, COMPONENT_CATEGORIES } from "./componentCategories";
import { nodeTypes, edgeTypes } from "./nodeTypes";

import ComponentPalette from "./components/ComponentPalette";
import EditorWorkbench from "./workbench/EditorWorkbench";
import StartScreen from "./workbench/StartScreen";
import BottomPanel from "./components/BottomPanel";
import WaveformViewer from "./components/WaveformViewer";
import AiSidebar from "./components/AiSidebar";
import { AuthModal, OnboardingModal, FeedbackModal, ByokModal } from "./components/Modals";
import CustomBlockModal from "./components/CustomBlockModal";

let _onboardingShownThisSession = false;
const EMPTY_FILES = Object.freeze({});

export default function App() {
  const { theme, preferences, updatePreferences } = useWorkbenchTheme();
  React.useEffect(() => {
    const id = "rtl-copilot-styles";
    if (document.getElementById(id)) return;
    const el = document.createElement("style");
    el.id = id;
    el.textContent = GLOBAL_CSS;
    document.head.appendChild(el);
  }, []);

  const [nodes, setNodes, _onNodesChange] = useNodesState([]);
  const [edges, setEdges, _onEdgesChange] = useEdgesState([]);

  const onNodesChange = React.useCallback((changes) => {
    _onNodesChange(changes);
    if (changes.some((c) => c.type !== "select" && c.type !== "dimensions")) setIsDirty(true);
  }, [_onNodesChange]);

  const onEdgesChange = React.useCallback((changes) => {
    _onEdgesChange(changes);
    if (changes.some((c) => c.type !== "select")) setIsDirty(true);
  }, [_onEdgesChange]);

  const [selected, setSelected] = useState(COMPONENTS[0]);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const [canonicalIR,    setCanonicalIR]    = useState(null);  
  const [activeRtlFile,  setActiveRtlFile]  = useState("top.v");
  const [docState, setDocState] = useState(createDocumentState);
  const [tbSteps,        setTbSteps]        = useState([{ time: 0, values: {} }]);
  const [tbConfig,       setTbConfig]       = useState({
    resetType: "sync", resetActive: "high",
    useCornerCases: false, useRandom: false,
    numRandomSteps: 8, randomSeed: "",
    simDurationNs: 2000,
  });
  const [tbConfigDirty, setTbConfigDirty] = useState(false);

  const updateTbConfig = (updater) => {
    setTbConfig(updater);
    if (tbReady) setTbConfigDirty(true);
  };

  const [verifyHistory,      setVerifyHistory]      = useState([]);
  const [verifyLoading,      setVerifyLoading]      = useState(false);
  const [verifyExpanded,     setVerifyExpanded]     = useState({});
  const [verifyRandomWarning, setVerifyRandomWarning] = useState(false);
  const [verifyAutoLoading,  setVerifyAutoLoading]  = useState(false);
  const [verifyIntent,       setVerifyIntent]       = useState("");
 
  const [params, setParams] = useState([{ name: "DATA_WIDTH", value: "8" }]);

  const [promptValue, setPromptValue] = useState("");
  const [chatHistory, setChatHistory] = useState([{ role: "assistant", text: "Hello! I can help you design circuits. What should we build?" }]);
  const [isAiOpen,    setIsAiOpen]    = useState(false);
  const [aiLoading,   setAiLoading]   = useState(false);
  const [aiMode,      setAiMode]      = useState("build");

  const [showBottomPanel,    setShowBottomPanel]    = useState(false);
  const [activeTab,          setActiveTab]          = useState("rtl");
  const [bottomPanelHeight,  setBottomPanelHeight]  = useState(() => preferences.bottomHeight);
  const [drcLogs,            setDrcLogs]            = useState([]);


  useEffect(() => { loadPortContract(); }, []);

  const [showWaveform,     setShowWaveform]     = useState(false);
  const [simulating,       setSimulating]       = useState(false);
  const [waveformHeight,   setWaveformHeight]   = useState(420);
  const simRunSeqRef = useRef(0);

  const [toast, setToast] = useState(null);
  const showToast = (msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const [isFeedbackOpen,      setIsFeedbackOpen]      = useState(false);
  const [feedbackRating,      setFeedbackRating]      = useState(0);
  const [feedbackText,        setFeedbackText]        = useState("");
  const [feedbackTrigger,     setFeedbackTrigger]     = useState("");
  const [feedbackSubmitting,  setFeedbackSubmitting]  = useState(false);
  const [feedbackWhatBuilding, setFeedbackWhatBuilding] = useState("");
  const [feedbackAiAccuracy,  setFeedbackAiAccuracy]  = useState("");
  const [feedbackBlockers,    setFeedbackBlockers]    = useState([]);
  const [feedbackWouldPay,    setFeedbackWouldPay]    = useState("");

  // Feedback is only ever opened by the user (project menu / command palette).
  const openFeedback = () => {
    setFeedbackTrigger("manual");
    setFeedbackRating(0);
    setFeedbackText("");
    setIsFeedbackOpen(true);
  };

  const [isDirty,   setIsDirty]   = useState(false);
  const [isSaving,  setIsSaving]  = useState(false);

  const [user,             setUser]             = useState(null);
  const [isAuthOpen,       setIsAuthOpen]       = useState(false);
  const [isDropdownOpen,   setIsDropdownOpen]   = useState(false);
  const [projects,         setProjects]         = useState([]);
  const [projectName,      setProjectName]      = useState("Untitled Design");
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [projectsLoading,  setProjectsLoading]  = useState(false);
  const [isByokOpen,       setIsByokOpen]       = useState(false);
  const [byokKey,          setByokKey]          = useState(() => localStorage.getItem("rtl_byok_key") || "");
  const [byokProvider,     setByokProvider]     = useState(() => localStorage.getItem("rtl_byok_provider") || "openai");
  const [byokModel,        setByokModel]        = useState(() => localStorage.getItem("rtl_byok_model") || "");

  const [isCustomBlockOpen, setIsCustomBlockOpen] = useState(false);
  const [customBlocks,      setCustomBlocks]      = useState([]);

  const [showOnboarding,     setShowOnboarding]     = useState(false);
  const [onboardingData,     setOnboardingData]     = useState({ name: "", org: "", jobTitle: "", purpose: "" });
  const [onboardingSubmitting, setOnboardingSubmitting] = useState(false);

  const [hasEntered,   setHasEntered]   = useState(false);
  const [currentPage,  setCurrentPageRaw]  = useState("app");
  const [physicalRequest, setPhysicalRequest] = useState(0);
  // Physical Design is a workspace inside the shell, not a separate page.
  const setCurrentPage = (page) => (page === "pd" ? setPhysicalRequest((n) => n + 1) : setCurrentPageRaw(page));
  const [isMobile,     setIsMobile]     = useState(() => window.innerWidth < 1024);
  const [rfInstance,   setRfInstance]   = useState(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const _authHeaders = async () => {
    if (OFFLINE_MODE) {
      const headers = { "Content-Type": "application/json" };
      const storedKey = localStorage.getItem("rtl_byok_key") || "";
      if (storedKey.trim()) {
        headers["X-User-Api-Key"] = storedKey.trim();
        headers["X-User-Api-Provider"] = localStorage.getItem("rtl_byok_provider") || "openai";
        const storedModel = localStorage.getItem("rtl_byok_model") || "";
        if (storedModel.trim()) headers["X-User-Model"] = storedModel.trim();
      }
      return headers;
    }
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    const storedKey = localStorage.getItem("rtl_byok_key") || "";
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (storedKey.trim()) headers["X-User-Api-Key"] = storedKey.trim();
    const storedProvider = localStorage.getItem("rtl_byok_provider") || "openai";
    if (storedKey.trim()) headers["X-User-Api-Provider"] = storedProvider;
    const storedModel = localStorage.getItem("rtl_byok_model") || "";
    if (storedKey.trim() && storedModel.trim()) headers["X-User-Model"] = storedModel.trim();
    return headers;
  };

  useEffect(() => {
    if (!user) { setCustomBlocks([]); return; }
    (async () => {
      try {
        const headers = await _authHeaders();
        const res  = await fetch(`${API_BASE}/custom_blocks`, { headers });
        const data = await res.json();
        if (data.status === "ok") setCustomBlocks(data.blocks || []);
      } catch (e) { /* non-fatal */ }
    })();
  }, [user]);

  const fetchProjects = async () => {
    setProjectsLoading(true);
    try {
      const headers = await _authHeaders();
      const res = await fetch(`${API_BASE}/projects`, { headers });
      if (res.status === 401) { setUser(null); return; }
      const d = await res.json();
      if (d.status === "ok") setProjects(d.projects || []);
    } catch (e) { console.error("fetchProjects:", e); }
    finally { setProjectsLoading(false); }
  };

  useEffect(() => {
    if (OFFLINE_MODE) {
      setUser({ id: "local_user", name: "Local User", email: "local@offline.dev", avatar: null });
      fetchProjects();
      return;
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        setUser({ id: u.id, name: u.user_metadata?.full_name || u.email, email: u.email, avatar: u.user_metadata?.avatar_url || null });
        fetchProjects();
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const u = session.user;
        const profile = { id: u.id, name: u.user_metadata?.full_name || u.email, email: u.email, avatar: u.user_metadata?.avatar_url || null };
        setUser(profile);
        setIsAuthOpen(false);
        fetchProjects();
        if (event === "SIGNED_IN") {
          setHasEntered(true);
          const key = `rtl_onboarded_${session.user.id}`;
          if (!localStorage.getItem(key) && !_onboardingShownThisSession) {
            _onboardingShownThisSession = true;
            setOnboardingData((d) => ({ ...d, name: session.user.user_metadata?.full_name || "" }));
            setTimeout(() => setShowOnboarding(true), 600);
          }
        }
      } else {
        setUser(null); setProjects([]);
      }
    });
    return () => subscription.unsubscribe();
  }, []); 

  const handleSignIn = async () => {
    const IS_DESKTOP = typeof window !== "undefined" && window.electronAPI !== undefined;
  await supabase.auth.signInWithOAuth({ 
  provider: "google", 
  options: { 
    redirectTo: IS_DESKTOP ? "http://localhost:5173" : window.location.origin,
    queryParams: {
      prompt: "select_account",
    },
  } 
});
  };

  const handleSignOut = async () => {
    if (isDirty && nodes.length > 0) {
      if (!window.confirm("You have unsaved changes. Sign out and lose them?")) return;
    }
    await supabase.auth.signOut();
    setUser(null); setProjects([]); setIsAuthOpen(false);
    _resetCanvas();
  };


  const _resetCanvas = () => {
    setNodes([]); setEdges([]);
    setParams([{ name: "DATA_WIDTH", value: "8" }]);
    graph.replaceProjectGraph();
    artifacts.newProjectSession();
    setDocState(resetDocuments());
    setAiLoading(false);
    setCanonicalIR(null);
    setShowWaveform(false); setWaveformHeight(420);
    // Clear DRC results too — otherwise a stale "combinational loop" message from
    // the previous circuit keeps blocking simulation of the new one.
    setDrcLogs([]);
    simRunSeqRef.current = 0;
    setVerifyHistory([]);
    setChatHistory([{ role: "assistant", text: "Hello! I can help you design circuits. What should we build?" }]);
    setTbSteps([{ time: 0, values: {} }]); setTbConfigDirty(false);
    setCurrentProjectId(null); setProjectName("Untitled Design"); setIsDirty(false);
  };


  const saveProject = async () => {
    if (!user) { setIsAuthOpen(true); return; }
    if (isSaving) return;
    if (nodes.length === 0) { showToast("Nothing to save — add some blocks first", "error"); return; }
    setIsSaving(true);
    const canvas = {
      nodes: nodes.map(stripNodeForSave),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle, targetHandle: e.targetHandle, type: e.type, data: e.data })),
      params,
    };
    try {
      let ok = false;
      const headers = await _authHeaders();
      if (currentProjectId) {
        const res = await fetch(`${API_BASE}/projects/${currentProjectId}`, { method: "PUT", headers, body: JSON.stringify({ name: projectName, canvas }) });
        const d = await res.json();
        ok = d.status === "ok";
      } else {
        const res = await fetch(`${API_BASE}/projects`, { method: "POST", headers, body: JSON.stringify({ name: projectName, description: "", canvas }) });
        const d = await res.json();
        if (d.status === "ok") { setCurrentProjectId(d.project?.id || null); ok = true; }
        if (d.status === "not_configured") { showToast("Supabase not configured — check backend .env", "error"); return; }
      }
      await fetchProjects();
      if (ok) {
        showToast("Project saved!", "success");
        const saveCount = parseInt(localStorage.getItem("rtl_save_count") || "0") + 1;
        localStorage.setItem("rtl_save_count", saveCount);
      }
    } catch (e) {
      console.error("saveProject:", e);
      showToast("Save failed — check console", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const loadSeqRef = useRef(0);
  const loadProject = async (proj) => {
    if (isDirty && nodes.length > 0) {
      if (!window.confirm("You have unsaved changes. Load anyway and lose them?")) return;
    }
    const loadSeq = ++loadSeqRef.current;
    try {
      const headers = await _authHeaders();
      const res = await fetch(`${API_BASE}/projects/${proj.id}/load`, { headers });
      if (loadSeq !== loadSeqRef.current) return; // a newer open request superseded this one
      if (res.status === 404) { showToast("Project not found", "error"); await fetchProjects(); return; }
      if (res.status === 403) { showToast("Access denied", "error"); return; }
      const d = await res.json();
      if (loadSeq !== loadSeqRef.current) return;
      if (d.status === "ok" && d.project?.canvas) {
        const { nodes: ns, edges: es, params: ps } = d.project.canvas;
        graph.replaceProjectGraph();
        artifacts.newProjectSession();
        setDocState(resetDocuments());
        setAiLoading(false);
        setNodes((ns || []).map((n) => hydrateNode(n)));
        setEdges((es || []).map((e) => ({ ...e, type: e.data?.isFsm ? "fsm" : "smoothstep", animated: false })));
        if (ps) setParams(ps);
        setProjectName(d.project.name); setCurrentProjectId(proj.id);
        setIsDirty(false);
        setCanonicalIR(null);
        setShowWaveform(false); setWaveformHeight(420);
        setDrcLogs([]);
        simRunSeqRef.current = 0;
        setVerifyHistory([]);
        setTbSteps([{ time: 0, values: {} }]); setTbConfigDirty(false);
        showToast(`Loaded "${proj.name}"`, "success");
      } else {
        showToast("Failed to load — project data is empty", "error");
      }
    } catch (e) { console.error("loadProject:", e); showToast("Failed to load project", "error"); }
  };

  const deleteProject = async (projId, projName) => {
    if (!user) return;
    if (!window.confirm(`Delete "${projName}"? This cannot be undone.`)) return;
    try {
      const headers = await _authHeaders();
      const res = await fetch(`${API_BASE}/projects/${projId}`, { method: "DELETE", headers });
      if (res.status === 403) { showToast("Access denied", "error"); return; }
      if (currentProjectId === projId) _resetCanvas();
      await fetchProjects();
      showToast("Project deleted", "success");
    } catch (e) { console.error("deleteProject:", e); showToast("Delete failed", "error"); }
  };

  const handleValueChange = useCallback((nodeId, newValue) => {
    // Any canvas edit invalidates the AI-supplied canonicalIR so generateVerilog
    // rebuilds from the live canvas (compileIR) instead of emitting stale RTL.
    setCanonicalIR(null);
    setNodes((nds) => nds.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, value: newValue } } : node));
  }, [setNodes]);

  // Generic node field updater — avoids stale closure over node.id
  const _updateNodeField = useCallback((nodeId, field, value) => {
    setCanonicalIR(null);
    setNodes((ns) => ns.map((n) => n.id === nodeId ? { ...n, data: { ...n.data, [field]: value } } : n));
  }, [setNodes]);

  const hydrateNode = useCallback((node) => {
    const nid = node.id;
    return {
      ...node,
      data: {
        ...node.data,
        onChangeValue: handleValueChange,
        onDelete: (id) => { setCanonicalIR(null); setNodes((nds) => nds.filter((n) => n.id !== id)); setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id)); },
        setWidth:       (w) => _updateNodeField(nid, "width", w),
        setBitIndex:    (i) => _updateNodeField(nid, "bitIndex", i),
        setMuxSize:     (s) => {
          const numInputs = parseInt(s) || 2;
          const selWidth  = Math.max(1, Math.ceil(Math.log2(numInputs)));
          setCanonicalIR(null);
          setNodes((ns) => ns.map((n) => n.id === nid ? { ...n, data: { ...n.data, muxSize: s, selWidth } } : n));
        },
        setJoinerSize:  (s) => _updateNodeField(nid, "joinerSize", s),
        setValue:       (v) => _updateNodeField(nid, "value", v),
        setIterations:  (it) => _updateNodeField(nid, "iterations", it),
        setFifoDepth:   (v) => _updateNodeField(nid, "fifoDepth", v),
        setAeThresh:    (v) => _updateNodeField(nid, "aeThresh", v),
        rename:         (name) => _updateNodeField(nid, "name", name),
        setLsbPriority: (v) => _updateNodeField(nid, "lsbPriority", v),
        setFsmOutputs:  (v) => _updateNodeField(nid, "fsmOutputs", v),
        setEdgeType:    (v) => _updateNodeField(nid, "edgeType", v),
        setAddrWidth:   (v) => _updateNodeField(nid, "addrWidth", v),
        setCountDir:      (v) => _updateNodeField(nid, "countDir", v),
        setSrMode:        (v) => _updateNodeField(nid, "srMode", v),
        setShiftDir:      (v) => _updateNodeField(nid, "shiftDir", v),
        setAccWidth:      (v) => _updateNodeField(nid, "accWidth", v),
        setPipelineStages:(v) => _updateNodeField(nid, "pipelineStages", v),
      },
    };
  }, [setNodes, setEdges, handleValueChange, _updateNodeField]);

  // Rehydrate a history snapshot into live ReactFlow state (undo/redo).
  const applySnapshot = useCallback((snap) => {
    setCanonicalIR(null);
    setNodes(snap.nodes.map((n) => hydrateNode(n)));
    setEdges(snap.edges.map((e) => ({
      ...e,
      type: e.data?.isFsm ? "fsm" : "smoothstep",
      animated: false,
      style: { strokeWidth: 1.5, stroke: e.data?.isFsm ? T.purple : `${T.blue}cc` },
    })));
    setParams(snap.params.map((p) => ({ ...p })));
    setIsDirty(true);
  }, [hydrateNode, setNodes, setEdges]);

  const graph = useGraphController({ nodes, edges, params, applySnapshot });

  const sourceFp = useMemo(() => sourceFingerprint(serializeGraph({ nodes, edges, params })), [nodes, edges, params]);
  const stimulusFp = useMemo(() => JSON.stringify({ tbSteps, tbConfig }), [tbSteps, tbConfig]);
  const artifacts = useArtifactController({ sourceFp, stimulusFp, revision: graph.revision });

  const verilogFiles  = artifacts.rtl?.content ?? EMPTY_FILES;
  const testbenchCode = artifacts.testbench?.content ?? null;
  const simulationResult = artifacts.simulation?.content ?? null;
  const rtlReady = !!artifacts.rtl;
  const tbReady  = !!artifacts.testbench;
  const rtlStatus = artifacts.status.rtl;
  const tbStatus  = artifacts.status.testbench;
  const simStatus = artifacts.status.simulation;
  const exportReady  = rtlStatus === "current" && Object.keys(verilogFiles).length > 0;
  const exportReason = rtlStatus === "stale" ? "RTL is out of date — regenerate it to export."
    : rtlStatus === "source-unverified" ? "RTL source could not be verified — regenerate it to export."
    : "Generate RTL first.";
  const simBlocked = rtlStatus !== "current" || tbStatus !== "current";
  const simBlockedReason = rtlStatus !== "current" ? "RTL is out of date — regenerate it first." : "Testbench is out of date — regenerate it first.";


  const acceptAiRtl = useCallback((files, aiNodes, aiEdges) => {
    const fp = sourceFingerprint(serializeGraph({ nodes: aiNodes, edges: aiEdges, params }));
    artifacts.setRtl(files, { sourceFingerprint: fp, stimulusFingerprint: null });
  }, [params, artifacts]); // eslint-disable-line

  // ── Inspector: selection, edits, and invalid-connection reporting ──────────
  const portContractApi = useMemo(() => ({ canonical: pcCanonical, validHandles: pcValidHandles, resolveWidth: pcResolveWidth }), []);
  const selection = useMemo(() => ({
    nodeIds: nodes.filter((n) => n.selected).map((n) => n.id),
    edgeIds: edges.filter((e) => e.selected).map((e) => e.id),
  }), [nodes, edges]);
  const invalidConnections = useMemo(() => findInvalidConnections(graph.snapshot, portContractApi), [graph.snapshot, portContractApi]);
  const invalidEdgeIds = useMemo(() => new Set(invalidConnections.map((w) => w.edgeId)), [invalidConnections]);
  const displayEdges = useMemo(() => invalidEdgeIds.size === 0 ? edges : edges.map((e) =>
    invalidEdgeIds.has(e.id) ? { ...e, style: { ...(e.style || {}), stroke: T.red, strokeDasharray: "5 4" } } : e), [edges, invalidEdgeIds]);

  const applyInspector = useCallback((sel, fieldId, value) => {
    setCanonicalIR(null);
    if (sel.nodeIds.length) setNodes((ns) => applyInspectorEdit({ selection: sel, fieldId, value, snapshot: { nodes: ns, edges: [], params: [] } }).nodes);
    else setEdges((es) => applyInspectorEdit({ selection: sel, fieldId, value, snapshot: { nodes: [], edges: es, params: [] } }).edges);
    setIsDirty(true);
  }, [setNodes, setEdges]);

  const deleteSelection = useCallback((sel) => {
    const ids = new Set(sel.nodeIds);
    const edgeIds = new Set(sel.edgeIds || []);
    setCanonicalIR(null);
    setNodes((ns) => ns.filter((n) => !ids.has(n.id)));
    setEdges((es) => es.filter((e) => !ids.has(e.source) && !ids.has(e.target) && !edgeIds.has(e.id)));
    setIsDirty(true);
  }, [setNodes, setEdges]);

  const revealEdge = useCallback((edgeId) => {
    setNodes((ns) => ns.map((n) => n.selected ? { ...n, selected: false } : n));
    setEdges((es) => es.map((e) => ({ ...e, selected: e.id === edgeId })));
  }, [setNodes, setEdges]);

  // ── Canvas shortcuts (copy / paste / duplicate / delete / select all / nudge / undo) ──
  const clipboardRef = useRef(null);
  const pasteCountRef = useRef(0);

  const withDeselected = (list) => list.map((x) => (x.selected ? { ...x, selected: false } : x));

  const pasteFrom = useCallback((clip, offsetStep) => {
    if (!clip || !clip.nodes.length) return;
    const live = serializeGraph({ nodes, edges, params });
    const n = offsetStep;
    const out = pasteClipboard(clip, live, { offset: { x: 40 * n, y: 40 * n } });
    setCanonicalIR(null);
    setNodes((ns) => [...withDeselected(ns), ...out.nodes.map((x) => hydrateNode(x))]);
    setEdges((es) => [...withDeselected(es), ...out.edges.map((e) => ({
      ...e, type: e.data?.isFsm ? "fsm" : "smoothstep", animated: false,
      style: { strokeWidth: 1.5, stroke: e.data?.isFsm ? T.purple : `${T.blue}cc` },
    }))]);
    setIsDirty(true);
  }, [nodes, edges, params, hydrateNode, setNodes, setEdges]);

  const runCanvasShortcut = useCallback((action) => {
    const live = () => serializeGraph({ nodes, edges, params });
    switch (action.id) {
      case "undo": graph.undo(); break;
      case "redo": graph.redo(); break;
      case "copy":
        if (selection.nodeIds.length) { clipboardRef.current = copySelection(live(), selection.nodeIds); pasteCountRef.current = 0; showToast(`Copied ${selection.nodeIds.length} block${selection.nodeIds.length > 1 ? "s" : ""}`, "info"); }
        break;
      case "paste": pasteFrom(clipboardRef.current, ++pasteCountRef.current); break;
      case "duplicate":
        if (selection.nodeIds.length) pasteFrom(copySelection(live(), selection.nodeIds), 1);
        break;
      case "delete":
        if (selection.nodeIds.length || selection.edgeIds.length) deleteSelection(selection);
        break;
      case "selectAll":
        setEdges((es) => withDeselected(es));
        setNodes((ns) => ns.map((x) => ({ ...x, selected: true })));
        break;
      case "nudge":
        if (selection.nodeIds.length) {
          const ids = new Set(selection.nodeIds);
          setNodes((ns) => ns.map((x) => ids.has(x.id) ? { ...x, position: { x: x.position.x + action.dx, y: x.position.y + action.dy } } : x));
          setIsDirty(true);
        }
        break;
      default: break;
    }
  }, [nodes, edges, params, selection, graph, pasteFrom, deleteSelection, setNodes, setEdges]); // eslint-disable-line

  const shortcutRef = useRef(runCanvasShortcut);
  shortcutRef.current = runCanvasShortcut;
  const modalOpen = isAuthOpen || showOnboarding || isCustomBlockOpen || isByokOpen || isFeedbackOpen;
  useEffect(() => {
    const key = (e) => {
      const action = resolveShortcut(e, { modalOpen: modalOpen || docState.activeId !== "canvas" || !!document.querySelector(".wb-pd:not([hidden])"), hasTextSelection: !!window.getSelection?.()?.toString() });
      if (!action || ["rtl", "simulate", "check"].includes(action.id)) return;
      e.preventDefault();
      shortcutRef.current(action);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [modalOpen, docState.activeId]);

  // ── Documents ─────────────────────────────────────────────────────────────
  const openDoc = useCallback((doc) => setDocState((s) => openDocument(s, doc)), []);
  const closeDoc = useCallback((id) => setDocState((s) => closeDocument(s, id)), []);
  const openRtl = useCallback((file = "top.v") => openDoc({ id: `rtl:${file}`, kind: "rtl", resourceId: file, title: file }), [openDoc]);
  const openTestbench = useCallback(() => openDoc({ id: "testbench", kind: "testbench", title: "top_tb.v" }), [openDoc]);

  const revealNode = useCallback((nodeId) => {
    openDoc({ id: "canvas", kind: "canvas", title: "Canvas" });
    setEdges((es) => es.map((e) => (e.selected ? { ...e, selected: false } : e)));
    setNodes((ns) => ns.map((n) => ({ ...n, selected: n.id === nodeId })));
    setTimeout(() => rfInstance?.fitView({ nodes: [{ id: nodeId }], duration: 250, maxZoom: 1.2, padding: 0.4 }), 50);
  }, [openDoc, setNodes, setEdges, rfInstance]);

  const updateParams = useCallback((next) => { setCanonicalIR(null); setParams(next); }, []);

  const renderDocument = (doc) => {
    if (!doc) return null;
    if (doc.kind === "settings") {
      return (
        <ProjectSettingsDocument
          projectName={projectName} onRename={setProjectName}
          params={params} onParamsChange={updateParams}
          hasNodes={nodes.length > 0}
          onClear={() => { if (window.confirm("Clear the canvas? This will remove all blocks and connections.")) _resetCanvas(); }}
        />
      );
    }
    const isTb = doc.kind === "testbench";
    const content = isTb ? testbenchCode : verilogFiles[doc.resourceId];
    const status = isTb ? tbStatus : rtlStatus;
    const empty = content == null ? (isTb ? documentEmptyState("testbench", "missing") : (rtlReady ? "This file is no longer part of the generated output." : documentEmptyState("rtl", "missing"))) : documentEmptyState(doc.kind, status);
    if (empty || content == null) return <div className="wb-empty-doc"><p>{empty}</p></div>;
    return <GeneratedCodeDocument fileName={doc.title} content={content} status={status} />;
  };

  const handleDeleteCustomBlock = async (blockId) => {
    try {
      const headers = await _authHeaders();
      await fetch(`${API_BASE}/custom_blocks/${blockId}`, { method: "DELETE", headers });
      setCustomBlocks(prev => prev.filter(b => b.id !== blockId));
      showToast("Custom block deleted", "info");
    } catch (e) {
      showToast("Failed to delete block", "error");
    }
  };

  // New blocks land at the visible canvas centre (converted from screen to flow
  // coordinates), staggered so repeated adds do not stack exactly.
  const BLOCK_SIZE = { w: 160, h: 120 };
  const SNAP_GRID = GRID;
  const nextBlockPosition = () => {
    const pane = document.querySelector(".react-flow");
    if (rfInstance?.screenToFlowPosition && pane) {
      const r = pane.getBoundingClientRect();
      const tl = rfInstance.screenToFlowPosition({ x: r.left, y: r.top });
      const br = rfInstance.screenToFlowPosition({ x: r.right, y: r.bottom });
      const spot = findFreePosition({
        bounds: { x: tl.x, y: tl.y, width: br.x - tl.x, height: br.y - tl.y },
        size: BLOCK_SIZE,
        existing: nodes.map((n) => ({ x: n.position.x, y: n.position.y, w: n.width || BLOCK_SIZE.w, h: n.height || BLOCK_SIZE.h })),
      });
      return preferences.snapToGrid ? snapPoint(spot, SNAP_GRID) : spot;
    }
    return { x: (nodes.length % MAX_COLS) * GRID_X + 50, y: Math.floor(nodes.length / MAX_COLS) * GRID_Y + 50 };
  };

  // `item` defaults to the library selection; `at` is a flow-space drop point.
  const addNode = (item = selectedRef.current, at = null) => {
    if (!item || typeof item.type !== "string") return;
    setCanonicalIR(null);
    const position = at ? (preferences.snapToGrid ? snapPoint(at, SNAP_GRID) : at) : nextBlockPosition();
    const idx = nextFreeIndex(nodes, item.type);
    const id  = `${item.type}_${idx}`;
    const cordicOps = ["sine_cos", "arctan", "sinh_cosh", "tanh", "exp", "ln", "sqrt"];
    if (item.type === "custom_block") {
      (async () => {
        let customVerilog = item.customVerilog || "";
        if (!customVerilog && item.customBlockId) {
          try {
            const headers = await _authHeaders();
            const res  = await fetch(`${API_BASE}/custom_blocks/${item.customBlockId}/full`, { headers });
            const data = await res.json();
            if (data.status === "ok") customVerilog = data.verilog || "";
          } catch (e) { /* fallback to empty */ }
        }
        setNodes((nds) => [...nds, hydrateNode({
          id, type: "custom_block",
          position,
          data: {
            name: item.customName || id, label: item.label,
            customName:      item.customName,
            customPorts:     item.customPorts     || [],
            customBlockType: item.customBlockType || "",
            customVerilog,
            customBlockId:   item.customBlockId,
            width: "8", isMacro: true,
          },
        })]);
      })();
      return;
    }
    setNodes((nds) => [...nds, hydrateNode({
      id, type: item.type,
      position,
      data: { name: id, label: item.label, op: item.op, width: item.type === "macro_cordic" ? "16" : "8", value: 0, onChangeValue: handleValueChange, iterations: cordicOps.includes(item.op) ? "16" : undefined, isMacro: !!item.abstraction },
    })]);
  };

  const onCanvasDragOver = (e) => {
    if (e.dataTransfer?.types?.includes("application/x-rtl-block")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }
  };
  const onCanvasDrop = (e) => {
    if (!e.dataTransfer?.types?.includes("application/x-rtl-block") || !rfInstance?.screenToFlowPosition) return;
    e.preventDefault();
    const p = rfInstance.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    // Centre the block on the pointer.
    addNode(selectedRef.current, { x: p.x - BLOCK_SIZE.w / 2, y: p.y - BLOCK_SIZE.h / 2 });
  };

  const onNodesDelete = useCallback((deleted) => {
    setCanonicalIR(null);
    const ids = deleted.map((n) => n.id);
    setEdges((eds) => eds.filter((e) => !ids.includes(e.source) && !ids.includes(e.target)));
  }, [setEdges]);

  const onEdgesDelete = useCallback((deleted) => {
    setCanonicalIR(null);
    setEdges((eds) => eds.filter((e) => !deleted.find((d) => d.id === e.id)));
    setNodes((nds) => nds.map((node) => ({ ...node, style: { ...node.style, border: "2px solid #222", boxShadow: "none" } })));
  }, [setEdges, setNodes]);

  const onConnect = useCallback((params) => {
    setCanonicalIR(null);
    const sourceNode = nodes.find((n) => n.id === params.source);
    const targetNode = nodes.find((n) => n.id === params.target);
    const isFsmEdge  = sourceNode?.type === "fsm_state" && targetNode?.type === "fsm_state";
    setEdges((eds) => addEdge({
      ...params,
      type: isFsmEdge ? "fsm" : "smoothstep",
      data: { condition: isFsmEdge ? "1" : "", isFsm: isFsmEdge, isEditing: false },
      style: { strokeWidth: 1.5, stroke: isFsmEdge ? T.purple : `${T.blue}cc` },
    }, eds));
  }, [nodes, setEdges]);

  const onEdgeDoubleClick = useCallback((evt, edge) => {
    if (!edge.data?.isFsm) return;
    evt.stopPropagation();
    setEdges((eds) => eds.map((ed) => ({ ...ed, data: { ...ed.data, isEditing: ed.id === edge.id } })));
  }, [setEdges]);

  useEffect(() => {
    const onEdit = (e) => setEdges((eds) => eds.map((ed) => ({ ...ed, data: { ...ed.data, isEditing: ed.id === e.detail } })));
    const onDone = (e) => {
      const { id, val } = e.detail;
      setCanonicalIR(null);
      setEdges((eds) => eds.map((ed) => ed.id === id ? { ...ed, data: { ...ed.data, condition: val, isEditing: false } } : ed));
    };
    window.addEventListener("fsm-edge-edit", onEdit);
    window.addEventListener("fsm-edge-done", onDone);
    return () => { window.removeEventListener("fsm-edge-edit", onEdit); window.removeEventListener("fsm-edge-done", onDone); };
  }, [setEdges]);


  const isValidConnection = (connection) => {
    const source = nodes.find((n) => n.id === connection.source);
    const target = nodes.find((n) => n.id === connection.target);
    if (!source || !target) return false;
    if (connection.source === connection.target) return false;
    if (source.type === "output") return false;
    if (target.type === "input") return false;
    if (edges.some((e) => e.target === connection.target && e.targetHandle === connection.targetHandle)) return false;
    if ((target.data.op === "buf" || target.data.op === "not") && connection.targetHandle === "in1") return false;
    return true;
  };


  const calculateCircuit = (currentNodes, currentEdges) => {
    const memo = {};
    const computeNode = (nodeId) => {
      if (memo[nodeId] !== undefined) return memo[nodeId];
      const node = currentNodes.find((n) => n.id === nodeId);
      if (!node) return 0;
      if (node.type === "input" || node.type === "const" || node.data.op === "const") return node.data.value;
      if (node.type === "reg" || node.type === "fsm_state" || node.type.startsWith("macro_")) return parseInt(node.data.value || 0);
      const incoming = currentEdges.filter((e) => e.target === nodeId);
      const getValFromPin = (pinId) => { const edge = incoming.find((e) => e.targetHandle === pinId); return edge ? computeNode(edge.source) : 0; };
      const in0 = getValFromPin("in0") || getValFromPin("in");
      const in1 = getValFromPin("in1");
      let out = 0;
      if (node.type === "mux") {
        const numInputs = parseInt(node.data.muxSize || 2);
        const numSelBits = Math.max(1, Math.ceil(Math.log2(numInputs)));
        let selValue = 0;
        for (let i = 0; i < numSelBits; i++) selValue |= ((getValFromPin(`sel${i}`) || 0) & 1) << i;
        out = getValFromPin(`in${Math.min(selValue, numInputs - 1)}`) || 0;
      } else if (node.type === "splitter") {
        const rawRange = (node.data.bitIndex || "0").toString().trim();
        if (rawRange.includes(":")) {
          const [hiStr, loStr] = rawRange.split(":");
          const hi = parseInt(hiStr) || 0; const lo = parseInt(loStr) || 0;
          out = (in0 >> lo) & ((1 << (hi - lo + 1)) - 1);
        } else { out = (in0 >> (parseInt(rawRange) || 0)) & 1; }
      } else if (node.type === "concatenator") {
        out = (in0 << 8) | in1;
      } else if (node.type === "encoder") {
        out = 1 << in0;
      } else if (node.type === "decoder") {
        out = Math.log2(in0 & -in0); if (!isFinite(out)) out = 0;
      } else {
        switch (node.data.op || node.type) {
          case "and": out = in0 & in1; break; case "or":  out = in0 | in1; break;
          case "xor": out = in0 ^ in1; break; case "not": out = ~in0; break;
          case "buf": out = in0; break;  case "probe": out = in0; break;
          case "add": out = in0 + in1; break; case "sub": out = in0 - in1; break;
          case "mul": out = in0 * in1; break;
          case "eq":  out = (in0 === in1) ? 1 : 0; break;
          case "gt":  out = (in0 > in1)   ? 1 : 0; break;
          case "lt":  out = (in0 < in1)   ? 1 : 0; break;
          default: out = in0;
        }
      }
      out = out & ((1 << parseInt(node.data.width || 8)) - 1);
      memo[nodeId] = out;
      return out;
    };
    return currentNodes.map((node) => ({ ...node, data: { ...node.data, value: computeNode(node.id) } }));
  };

  const nodesRef = useRef(nodes);
  useEffect(() => { nodesRef.current = nodes; }, [nodes]);

  const nodeValuesKey = nodes.map((n) => n.data.value).join(",");
  useEffect(() => {
    const loops = detectLoops(nodesRef.current, edges);
    if (loops.length === 0) {
      setNodes((nds) => {
        const updated = calculateCircuit(nds, edges);
        const hasChanged = updated.some((node, i) => node.data.value !== nds[i]?.data.value);
        return hasChanged ? updated : nds;
      });
    }
  }, [edges, nodeValuesKey, setNodes]); // eslint-disable-line

  const triggerClockTick = () => {
    setNodes((nds) => {
      const valOf = (nodeId) => { const n = nds.find((x) => x.id === nodeId); return n ? (parseInt(n.data.value) || 0) : 0; };
      return nds.map((node) => {
        if (node.type === "reg") { const e = edges.find((e) => e.target === node.id && e.targetHandle === "d"); if (e) return { ...node, data: { ...node.data, value: valOf(e.source) } }; }
        if (node.type === "macro_counter") {
          const enEdge = edges.find((e) => e.target === node.id && e.targetHandle === "en");
          const en = enEdge ? valOf(enEdge.source) : 1;
          if (en) { const w = parseInt(node.data.width || 8); const max = Math.pow(2, w) - 1; const cur = parseInt(node.data.value) || 0; return { ...node, data: { ...node.data, value: cur >= max ? 0 : cur + 1 } }; }
        }
        if (node.type === "macro_shiftreg") {
          const mode = (node.data.srMode || "PISO").toUpperCase();
          const dir  = (node.data.shiftDir || "right").toLowerCase();
          const w    = parseInt(node.data.width || 8);
          const cur  = parseInt(node.data.value) || 0;
          const mask = Math.pow(2, w) - 1;

          const enEdge   = edges.find((e) => e.target === node.id && e.targetHandle === "en");
          const loadEdge = edges.find((e) => e.target === node.id && e.targetHandle === "load");
          const dinEdge  = edges.find((e) => e.target === node.id && e.targetHandle === "din");
          const sinEdge  = edges.find((e) => e.target === node.id && e.targetHandle === "sin");

          const en   = enEdge   ? valOf(enEdge.source)   : 1;
          const load = loadEdge ? valOf(loadEdge.source) : 0;
          const din  = dinEdge  ? valOf(dinEdge.source)  : 0;
          const sin  = sinEdge  ? (valOf(sinEdge.source) & 1) : 0;

          if (load && (mode === "PISO" || mode === "PIPO")) {
            return { ...node, data: { ...node.data, value: din & mask } };
          }
          if (en) {
            let next = cur;
            if (mode === "SISO" || mode === "SIPO") {
              // Serial in
              if (dir === "right") next = ((sin << (w - 1)) | (cur >> 1)) & mask;
              else                 next = ((cur << 1) | sin) & mask;
            } else if (mode === "PISO") {
              // Shift only (parallel load handled above)
              if (dir === "right") next = (cur >> 1) & mask;
              else                 next = (cur << 1) & mask;
            } else if (mode === "PIPO") {
              next = din & mask;  // PIPO: only load makes sense
            }
            return { ...node, data: { ...node.data, value: next } };
          }
        }
        if (node.type === "macro_mac") {
          const aEdge     = edges.find((e) => e.target === node.id && e.targetHandle === "a");
          const bEdge     = edges.find((e) => e.target === node.id && e.targetHandle === "b");
          const enEdge    = edges.find((e) => e.target === node.id && e.targetHandle === "en");
          const clearEdge = edges.find((e) => e.target === node.id && e.targetHandle === "clear");
          const en    = enEdge    ? valOf(enEdge.source)    : 0;
          const clr   = clearEdge ? valOf(clearEdge.source) : 0;
          const a     = aEdge     ? valOf(aEdge.source)     : 0;
          const b     = bEdge     ? valOf(bEdge.source)     : 0;
          const accW  = parseInt(node.data.accWidth || 32);
          const maxAcc = Math.pow(2, Math.min(accW, 32)) - 1; // JS safe-int guard
          const cur   = parseInt(node.data.value) || 0;
          if (clr) return { ...node, data: { ...node.data, value: 0 } };
          if (en)  return { ...node, data: { ...node.data, value: Math.min(cur + a * b, maxAcc) } };
        }
        return node;
      });
    });
  };

  const runDRC = () => {
    const errorNodes = new Set(); const warnNodes = new Set(); const logs = [];
    const note = (msg, objectId) => logs.push({ msg, objectId });
    const resolveOutWidth = (node, srcPort) => {
      if (!node) return 1;
      const w = pcResolveWidth(node.type, srcPort, "outputs", node.data);
      if (w === undefined) return parseInt(node.data.width || "1");
      return w;                                  // may be null = unconstrained
    };
    const expectedPinWidth = (node, pinId) =>
      pcResolveWidth(node.type, pinId, "inputs", node.data);

    nodes.forEach((targetNode) => {
      const incomingEdges = edges.filter((e) => e.target === targetNode.id);
      const usedHandles = new Set();
      incomingEdges.forEach((edge) => {
        const pinId = edge.targetHandle || "default";
        const srcNode = nodes.find((n) => n.id === edge.source);
        const srcPort = edge.sourceHandle || "out";
        if (usedHandles.has(pinId)) { errorNodes.add(targetNode.id); note(`❌ Collision: Multiple drivers on "${pinId}" of ${targetNode.data.name}`, targetNode.id); }
        usedHandles.add(pinId);
        if (!srcNode) return;
        const actualSrcWidth = resolveOutWidth(srcNode, srcPort);
        if (targetNode.type === "splitter" && pinId === "in") {
          const raw = (targetNode.data.bitIndex || "0").toString().trim();
          const hi  = parseInt(raw.includes(":") ? raw.split(":")[0] : raw) || 0;
          if (actualSrcWidth < hi + 1) { errorNodes.add(targetNode.id); errorNodes.add(srcNode.id); note(`📏 Splitter too narrow: ${srcNode.data.name} (${actualSrcWidth}-bit) → ${targetNode.data.name} needs ≥${hi+1} bits`, targetNode.id); }
          return;
        }
        const expected = expectedPinWidth(targetNode, pinId);
        if (expected === undefined) {
          errorNodes.add(targetNode.id);
          const valid = pcValidHandles(targetNode.type, "inputs", targetNode.data);
          note(`❌ Unknown pin: ${targetNode.data.name}.${pinId} is not an input of ${targetNode.type}` +
                    (valid.length ? ` (valid: ${valid.join(", ")})` : ""), targetNode.id);
        } else if (expected !== null && actualSrcWidth !== null &&
                   actualSrcWidth !== expected) {
          errorNodes.add(targetNode.id); errorNodes.add(srcNode.id);
          note(`📏 Width mismatch: ${srcNode.data.name}.${srcPort} (${actualSrcWidth}-bit) → ${targetNode.data.name}.${pinId} (expects ${expected}-bit)`, targetNode.id);
        }
      });
      // Canonicalise so a pin wired as "enable" satisfies a required "en".
      const connectedPins = new Set(
        incomingEdges.map((e) => pcCanonical(e.targetHandle, targetNode.type))
      );
      pcRequiredInputs(targetNode.type, targetNode.data).forEach((pin) => {
        if (!connectedPins.has(pin)) {
          warnNodes.add(targetNode.id);
          note(`⚠️  ${targetNode.data.name}: required pin "${pin}" unconnected`, targetNode.id);
        }
      });
    });
    detectLoops(nodes, edges).forEach((msg) => {
      const involved = nodes.filter((n) => msg.includes(n.data.name) || msg.includes(n.id));
      involved.forEach((n) => errorNodes.add(n.id));
      note(`🔄 ${msg}`, involved[0]?.id);
    });
    setNodes((nds) => nds.map((node) => {
      const isErr  = errorNodes.has(node.id);
      const isWarn = warnNodes.has(node.id);
      if (!isErr && !isWarn) { const { border: _b, boxShadow: _s, ...restStyle } = node.style || {}; return { ...node, style: restStyle }; }
      return { ...node, style: { ...(node.style || {}), border: isErr ? "2px solid #ef4444" : "2px solid #f59e0b", boxShadow: isErr ? "0 0 12px rgba(239,68,68,0.45)" : "0 0 10px rgba(245,158,11,0.4)" } };
    }));
    const structured = logs.map(({ msg, objectId }) => ({ objectId, msg, type: msg.startsWith("❌") || msg.startsWith("🔄") ? "error" : msg.startsWith("⚠") ? "warn" : "info" }));
    if (structured.length === 0) structured.push({ msg: "✅ Design checks passed — no issues found.", type: "pass" });
    setDrcLogs(structured);
    setShowBottomPanel(true);
    setActiveTab("drc");
  };

  const compileIR = () => {
    let hwN = []; let hwE = [];
    const macroTypes = ["macro_counter","macro_sync","macro_shiftreg","macro_rom","encoder","decoder","macro_fifo","macro_penc","macro_edgedet","macro_dpram","macro_cfgcounter","macro_mac","macro_cordic"];
    nodes.forEach((n) => {
      const w = n.data.width; const nm = n.data.name;
      if (n.type === "custom_block") {
        hwN.push({ id: n.id, type: "custom_block", name: nm, width: w,
          customName:      n.data.customName      || nm,
          customPorts:     n.data.customPorts     || [],
          customVerilog:   n.data.customVerilog   || "",
          customBlockType: n.data.customBlockType || "",
          customBlockId:   n.data.customBlockId   || "",
        });
        edges.filter((e) => e.target === n.id || e.source === n.id).forEach((e) => {
          if (!hwE.some((ex) => ex.src === e.source && ex.dst === e.target && ex.src_port === e.sourceHandle && ex.dst_port === e.targetHandle))
            hwE.push({ src: e.source, dst: e.target, src_port: e.sourceHandle, dst_port: e.targetHandle, condition: "1" });
        });
      } else if (macroTypes.includes(n.type)) {
        hwN.push({ id: n.id, type: n.type, name: nm, width: w, depth: n.data.depth || "256", joinerSize: n.data.joinerSize, fifoDepth: n.data.fifoDepth || "16", aeThresh: n.data.aeThresh || "4", lsbPriority: n.data.lsbPriority ?? 0, edgeType: n.data.edgeType ?? 0, addrWidth: n.data.addrWidth || "6", countDir: n.data.countDir ?? 1, srMode: n.data.srMode || "PISO", shiftDir: n.data.shiftDir || "right", terminalValue: n.data.terminalValue || null, accWidth: n.data.accWidth || "32", pipelineStages: n.data.pipelineStages ?? 1 });
        edges.filter((e) => e.target === n.id || e.source === n.id).forEach((e) => {
          if (!hwE.some((ex) => ex.src === e.source && ex.dst === e.target && ex.src_port === e.sourceHandle && ex.dst_port === e.targetHandle))
            hwE.push({ src: e.source, dst: e.target, src_port: e.sourceHandle, dst_port: e.targetHandle, condition: e.data?.condition || e.label || "1", ...(e.priority !== undefined ? { priority: e.priority } : {}) });
        });
      } else if (!n.data.isMacro) {
        hwN.push({ id: n.id, type: n.type, op: n.data.op, width: w, value: n.data.value, bitIndex: n.data.bitIndex, name: nm, muxSize: n.data.muxSize, joinerSize: n.data.joinerSize, fsmOutputs: n.data.fsmOutputs || [], srMode: n.data.srMode || "PISO", shiftDir: n.data.shiftDir || "right", isFsmOutput: n.data.isFsmOutput || false, overrides: n.data.overrides, default: n.data.default, fsm: n.data.fsm });
        edges.filter((e) => e.source === n.id || e.target === n.id).forEach((e) => {
          if (!hwE.some((ex) => ex.src === e.source && ex.dst === e.target && ex.src_port === e.sourceHandle && ex.dst_port === e.targetHandle))
            hwE.push({ src: e.source, dst: e.target, src_port: e.sourceHandle, dst_port: e.targetHandle, condition: e.data?.condition || e.label || "1", ...(e.priority !== undefined ? { priority: e.priority } : {}) });
        });
      }
    });
    const output_logic = nodes
      .filter((n) => n.id.startsWith("_output_mux") && n.data?.op === "__state_mux__")
      .map((n) => ({
        output:    n.data.name    || "",
        type:      "state_mux",
        fsm:       n.data.fsm    || "",
        default:   n.data.default    || "1'b0",
        overrides: n.data.overrides  || {},
      }));
    return { module: "top", parameters: Object.fromEntries(params.map((p) => [p.name, p.value])), ports: nodes.filter((n) => ["input","output"].includes(n.type)).map((n) => ({ id: n.id, name: n.data.name, dir: n.type, width: n.data.width })), nodes: hwN, edges: hwE, output_logic };
  };


  const generateVerilog = async () => {
    const ticket = artifacts.begin("rtl");
    const stamp = artifacts.snapshotStamp();
    try {
      let ir = canonicalIR ?? compileIR();
      // Patch custom blocks into IR — canonicalIR never contains them
      const _cbNodes = nodes.filter(n => n.type === "custom_block");
      if (_cbNodes.length > 0) {
        const _existingIds = new Set((ir.nodes || []).map(n => n.id));
        const _newCb = _cbNodes.filter(n => !_existingIds.has(n.id)).map(n => ({
          id: n.id, type: "custom_block", name: n.data.name, width: n.data.width,
          customName:      n.data.customName      || n.data.name,
          customPorts:     n.data.customPorts     || [],
          customVerilog:   n.data.customVerilog   || "",
          customBlockType: n.data.customBlockType || "",
          customBlockId:   n.data.customBlockId   || "",
        }));
        const _cbEdges = edges
          .filter(e => _cbNodes.some(n => n.id === e.source || n.id === e.target))
          .map(e => ({ src: e.source, dst: e.target, src_port: e.sourceHandle, dst_port: e.targetHandle, condition: "1" }))
          .filter(e => !(ir.edges||[]).some(x => x.src===e.src && x.dst===e.dst && x.src_port===e.src_port));
        ir = { ...ir, nodes: [...(ir.nodes||[]), ..._newCb], edges: [...(ir.edges||[]), ..._cbEdges] };
      }
      const res = await fetch(`${API_BASE}/generate_verilog`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ir }) });
      const data = await res.json().catch(() => null);
      if (!artifacts.isLatest(ticket)) { showToast("Discarded RTL result — the design changed while it was generating", "info"); return; }
      const files = res.ok && data
        ? (data.files && typeof data.files === "object" && Object.keys(data.files).length ? data.files
          : typeof data.verilog === "string" && data.verilog ? { "top.v": data.verilog } : null)
        : null;
      if (!files) { showToast(data?.error || data?.detail?.toString?.() || "RTL generation failed — previous output kept", "error"); return; }
      artifacts.setRtl(files, stamp);
      setActiveRtlFile("top.v"); setShowWaveform(false);
      showToast("RTL generated", "success");
    } catch (err) { showToast("Error generating Verilog", "error"); }
  };

  const generateTB = async () => {
    const ticket = artifacts.begin("testbench");
    const stamp = artifacts.snapshotStamp();
    try {
      const res = await fetch(`${API_BASE}/generate_testbench`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ir: compileIR(), stimulus: { steps: tbSteps, reset_type: tbConfig.resetType, reset_active: tbConfig.resetActive, use_corner_cases: tbConfig.useCornerCases, use_random: tbConfig.useRandom, num_random_steps: Number(tbConfig.numRandomSteps) || 8, random_seed: tbConfig.randomSeed !== "" ? parseInt(tbConfig.randomSeed, 10) : null, sim_duration_ns: Number(tbConfig.simDurationNs) || 2000 } }),
      });
      const data = await res.json().catch(() => null);
      if (!artifacts.isLatest(ticket)) { showToast("Discarded testbench result — the design changed while it was generating", "info"); return; }
      if (!res.ok || typeof data?.testbench !== "string" || !data.testbench) { showToast(data?.error || "Testbench generation failed — previous output kept", "error"); return; }
      artifacts.setTestbench(data.testbench, stamp); setTbConfigDirty(false);
      showToast("Testbench generated", "success");
    } catch (err) { showToast("Error generating Testbench", "error"); }
  };

  const runSimulation = async () => {
    const rtlA = artifacts.rtl, tbA = artifacts.testbench;
    if (!rtlA?.content["top.v"] || !tbA?.content) { showToast("Generate RTL and Testbench first", "error"); return; }
    if (simBlocked) { showToast(simBlockedReason, "error"); return; }
    const hasLoops = detectLoops(nodes, edges).length > 0;
    if (hasLoops) { showToast("Fix combinational loops (DRC tab) before simulating", "error"); setShowBottomPanel(true); setActiveTab("drc"); return; }
    const ticket = artifacts.begin("simulation");
    // Stamp by the inputs actually simulated, not by whatever the graph is when it finishes.
    const stamp = {
      sourceFingerprint: rtlA.sourceFingerprint === tbA.sourceFingerprint ? rtlA.sourceFingerprint : `${rtlA.sourceFingerprint}|${tbA.sourceFingerprint}`,
      stimulusFingerprint: tbA.stimulusFingerprint,
    };
    setSimulating(true);
    try {
      const response = await fetch(`${API_BASE}/simulate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ verilog_files: rtlA.content, testbench: tbA.content }) });
      const result = await response.json().catch(() => null);
      if (!artifacts.isLatest(ticket)) { showToast("Discarded simulation result — the design changed while it was running", "info"); return; }
      if (response.ok && result?.status === "success") {
        const runKey = ++simRunSeqRef.current;
        artifacts.setSimulation({ ...result, _runKey: runKey }, stamp);
        setShowWaveform(true);
        setWaveformHeight((h) => (h >= 200 ? h : 420));
        showToast("Simulation complete", "success");
      }
      else { showToast("Simulation failed — check console", "error"); setShowBottomPanel(true); }
    } catch (error) { showToast("Simulation error: " + error.message, "error"); }
    finally { setSimulating(false); }
  };

  const runVerification = async () => {
    if (!verilogFiles["top.v"]) { showToast("Generate RTL first (◈ RTL)", "error"); return; }
    const hasManualStepsWithExpected = tbSteps.some((s) => !s._auto && s.expected && Object.values(s.expected).some((v) => String(v).trim() !== ""));
    if (tbConfig.useRandom && !hasManualStepsWithExpected) { setVerifyRandomWarning(true); return; }
    setVerifyRandomWarning(false);
    setVerifyLoading(true);
    const ticket = artifacts.begin("verify");
    try {
      const headers = await _authHeaders();
      const res = await fetch(`${API_BASE}/ai_verify`, {
        method: "POST", headers,
        body: JSON.stringify({ ir: compileIR(), verilog_files: verilogFiles, design_intent: verifyIntent.trim(), stimulus: { steps: tbSteps, reset_type: tbConfig.resetType, reset_active: tbConfig.resetActive, use_corner_cases: tbConfig.useCornerCases, use_random: tbConfig.useRandom, num_random_steps: Number(tbConfig.numRandomSteps) || 8, random_seed: tbConfig.randomSeed !== "" ? parseInt(tbConfig.randomSeed, 10) : null, sim_duration_ns: Number(tbConfig.simDurationNs) || 2000 } }),
      });
      const data = await res.json();
      if (!artifacts.isLatest(ticket)) { showToast("Discarded verification result — the design changed while it was running", "info"); return; }
      const lastIter = (data.iterations || []).slice(-1)[0] || {};
      if (data.status !== "ok") { setVerifyHistory((h) => [...h, { role: "agent", text: data.error || data.summary || "Verification failed.", verdict: "error", pass_count: 0, fail_count: 0, iterations: [], testbench: "", console: "" }]); return; }
      setVerifyHistory((h) => [...h, { role: "agent", text: data.summary, verdict: data.verdict, pass_count: data.pass_count, fail_count: data.fail_count, issue_type: data.issue_type || "", next_action: data.next_action || "", iterations: data.iterations || [], edits: data.edits_applied || [], testbench: lastIter.testbench || "", console: lastIter.console || "" }]);
    } catch (err) { setVerifyHistory((h) => [...h, { role: "agent", text: `Connection error: ${err.message}`, verdict: "error", pass_count: 0, fail_count: 0, iterations: [], testbench: "", console: "" }]); }
    finally { setVerifyLoading(false); }
  };

  const runAutoVerification = async () => {
    if (!verilogFiles["top.v"]) { showToast("Generate RTL first (◈ RTL)", "error"); return; }
    setVerifyAutoLoading(true);
    const ticket = artifacts.begin("auto_verify");
    try {
      const headers = await _authHeaders();
      const res = await fetch(`${API_BASE}/ai_auto_verify`, { method: "POST", headers, body: JSON.stringify({ ir: compileIR(), verilog_files: verilogFiles }) });
      const data = await res.json();
      if (!artifacts.isLatest(ticket)) { showToast("Discarded verification result — the design changed while it was running", "info"); return; }
      if (data.status !== "ok") { setVerifyHistory((h) => [...h, { role: "auto_agent", text: data.error || "Auto-verification failed.", verdict: "error", confidence: "", circuit_type: "", test_plan: null, findings: [], iterations: [], suggested_fix: "" }]); return; }
      setVerifyHistory((h) => [...h, { role: "auto_agent", text: data.summary, verdict: data.verdict, confidence: data.confidence, circuit_type: data.circuit_type, circuit_description: data.circuit_description, test_plan: data.test_plan, findings: data.findings || [], root_cause: data.root_cause || "", suggested_fix: data.suggested_fix || "", coverage_assessment: data.coverage_assessment || "", iterations: data.iterations || [] }]);
    } catch (err) { setVerifyHistory((h) => [...h, { role: "auto_agent", text: `Connection error: ${err.message}`, verdict: "error", confidence: "", circuit_type: "", test_plan: null, findings: [], iterations: [], suggested_fix: "" }]); }
    finally { setVerifyAutoLoading(false); }
  };


  if (isMobile) {
    return (
      <div style={{ width: "100vw", height: "100vh", background: "#0b0d14", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: "'IBM Plex Sans', sans-serif", padding: "32px 24px", textAlign: "center" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');`}</style>
        <div style={{ width: "64px", height: "64px", borderRadius: "16px", background: "#0f1320", border: "1px solid #1a2030", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", marginBottom: "28px" }}>⌨</div>
        <h1 style={{ fontSize: "24px", fontWeight: "700", color: "#e2e8f0", letterSpacing: "-0.5px", marginBottom: "12px", lineHeight: 1.2 }}>RTL Copilot requires<br />a larger screen</h1>
        <p style={{ fontSize: "15px", color: "#475569", lineHeight: "1.65", maxWidth: "300px", marginBottom: "32px" }}>Circuit design, waveform simulation, and Verilog editing require a laptop or desktop display.</p>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px 20px", background: "#0f1320", border: "1px solid #1a2030", borderRadius: "10px", fontSize: "13px", color: "#334155", fontFamily: "'Ioskeley Mono', monospace" }}>
          <span style={{ color: "#2563eb" }}>min_width</span>
          <span style={{ color: "#475569" }}>=</span>
          <span style={{ color: "#34a870" }}>1024px</span>
        </div>
      </div>
    );
  }


  if (currentPage === "privacy") {
    return (
      <div style={{ width:"100vw", minHeight:"100vh", background:"#0b0d14", fontFamily:"'IBM Plex Sans',sans-serif", color:"#cdd5e0", overflowY:"auto" }}>
        <div style={{ maxWidth:"760px", margin:"0 auto", padding:"60px 32px" }}>
          <button onClick={() => setCurrentPage("app")} style={{ background:"none", border:"none", color:"#3b9eff", cursor:"pointer", fontSize:"13px", marginBottom:"32px", padding:0 }}>← Back</button>
          <h1 style={{ fontSize:"32px", fontWeight:"700", color:"#e2e8f0", marginBottom:"8px" }}>Privacy Policy</h1>
          <p style={{ fontSize:"13px", color:"#475569", marginBottom:"40px" }}>Last updated: March 2026</p>
          {[
            { title:"Information We Collect", body:"We collect information you provide when creating an account (name, email via Google OAuth), circuit designs you save to the cloud, feedback you submit, and usage data such as the number of AI generations used." },
            { title:"How We Use Your Information", body:"We use your information to provide and improve RTL Copilot, send important service updates, and analyse usage patterns to build better features." },
            { title:"AI Training Data (Free Plan)", body:"To improve RTL Copilot's AI circuit generation, circuit designs and prompts submitted by users on the Free plan may be used to train and evaluate our models. By using the Free plan, you consent to this use. Starter and Pro plan users are opted out of training data collection by default." },
            { title:"Data Storage", body:"Your data is stored securely on Supabase. Circuit designs are associated with your account and protected by row-level security — no other user can access your projects." },
            { title:"Contact", body:"For privacy questions or data requests, contact us at privacy@rtlcopilot.com" },
          ].map((s,i) => (
            <div key={i} style={{ marginBottom:"28px", paddingBottom:"28px", borderBottom:"1px solid #131820" }}>
              <h2 style={{ fontSize:"16px", fontWeight:"600", color:"#cbd5e1", marginBottom:"10px" }}>{s.title}</h2>
              <p style={{ fontSize:"14px", color:"#64748b", lineHeight:"1.8" }}>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (currentPage === "docs") {
    return (
      <div style={{ width:"100vw", minHeight:"100vh", background:"#0b0d14", fontFamily:"'IBM Plex Sans',sans-serif", color:"#cdd5e0", overflowY:"auto" }}>
        <div style={{ maxWidth:"760px", margin:"0 auto", padding:"60px 32px" }}>
          <button onClick={() => setCurrentPage("app")} style={{ background:"none", border:"none", color:"#3b9eff", cursor:"pointer", fontSize:"13px", marginBottom:"32px", padding:0 }}>← Back to app</button>
          <h1 style={{ fontSize:"32px", fontWeight:"700", color:"#e2e8f0", marginBottom:"8px" }}>Documentation</h1>
          <p style={{ fontSize:"14px", color:"#475569", marginBottom:"48px" }}>Everything you need to design, simulate, and export RTL circuits.</p>
          <p style={{ fontSize:"13px", color:"#475569", lineHeight:"1.8" }}>Full documentation lives in the app. Open RTL Copilot and click the Docs button in the toolbar for interactive help.</p>
        </div>
      </div>
    );
  }


  if (!hasEntered) {
    return <StartScreen hasDesign={nodes.length > 0} offline={OFFLINE_MODE} projects={projects} projectsLoading={projectsLoading}
      onEnter={() => setHasEntered(true)} onDescribe={() => {setHasEntered(true);setIsAiOpen(true);}}
      onOpenProject={async project => {await loadProject(project);setHasEntered(true);}}
      onRefresh={fetchProjects} onDocs={() => setCurrentPage("docs")} />;
  }

  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex", flexDirection: "column", fontFamily: T.fontUI, background: T.bg1, color: T.textPrimary }}>

      {/* Sign-in gate */}
      {!user && (
        <div style={{ position: "fixed", inset: 0, zIndex: 3000, background: "#080c14", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: T.fontUI }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "28px", fontWeight: "700", color: T.textPrimary, marginBottom: "8px" }}>RTL <span style={{ color: T.blue }}>Copilot</span></div>
            <div style={{ fontSize: "14px", color: T.textMuted, marginBottom: "32px" }}>Sign in to access the canvas</div>
            <button onClick={() => setIsAuthOpen(true)}
              style={{ padding: "10px 28px", fontSize: "14px", fontWeight: "600", background: `linear-gradient(135deg, ${T.blue}22, ${T.violet}22)`, border: `1px solid ${T.blue}55`, borderRadius: T.r8, color: T.blue, cursor: "pointer", fontFamily: T.fontUI }}>
              Sign in with Google
            </button>
            <div style={{ marginTop: "16px" }}>
              <button onClick={() => setHasEntered(false)} style={{ background: "none", border: "none", color: T.textMuted, fontSize: "12px", cursor: "pointer", fontFamily: T.fontUI }}>← Back to home</button>
            </div>
          </div>
        </div>
      )}

      <EditorWorkbench offline={OFFLINE_MODE}
        controls={{physicalRequest, projectSession: artifacts.projectSession, modalOpen: isAuthOpen || showOnboarding || isCustomBlockOpen || isByokOpen || isFeedbackOpen, setHasEntered, setCurrentPage, user, isAiOpen, setIsAiOpen, byokKey, setIsByokOpen,
        runDRC, triggerClockTick, rtlReady, tbReady, rtlStatus, tbStatus, simStatus, exportReady, exportReason, simBlocked, simBlockedReason,
        openFeedback, docState, openDoc, closeDoc, openRtl, openTestbench,
        undo: graph.undo, redo: graph.redo, canUndo: graph.canUndo, canRedo: graph.canRedo, nodes, simulating, generateVerilog, generateTB, runSimulation,
        setShowBottomPanel, setActiveTab, verilogFiles, testbenchCode, projectName, setProjectName, saveProject, isSaving, isDirty,
        showBottomPanel, fetchProjects, setIsAuthOpen, projects, projectsLoading, currentProjectId, loadProject, deleteProject, handleSignOut,
        resetCanvas: _resetCanvas, edgeCount: edges.length, setActiveRtlFile}}
        onFit={() => rfInstance?.fitView({padding:0.2})}
        onZoom={direction => direction > 0 ? rfInstance?.zoomIn() : rfInstance?.zoomOut()}
        snapToGrid={preferences.snapToGrid} onToggleSnap={() => updatePreferences({ snapToGrid: !preferences.snapToGrid })}
        showGrid={preferences.showGrid} onToggleGrid={() => updatePreferences({ showGrid: !preferences.showGrid })}
        selectionCount={selection.nodeIds.length + selection.edgeIds.length}
        renderDocument={renderDocument}
        inspector={(<SelectionInspector selection={selection} snapshot={graph.snapshot} contract={portContractApi}
          invalid={invalidConnections} onApply={applyInspector} onDelete={deleteSelection} onReveal={revealEdge} />)}
        palette={(<ComponentPalette embedded
          selected={selected}
          setSelected={setSelected}
          onAdd={() => addNode()}
          customBlocks={customBlocks}
          onCreateCustomBlock={() => setIsCustomBlockOpen(true)}
          onDeleteCustomBlock={handleDeleteCustomBlock}
        />)}
        canvas={(<ReactFlow
            nodes={nodes} edges={displayEdges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            onNodesDelete={onNodesDelete} onEdgesDelete={onEdgesDelete}
            isValidConnection={isValidConnection} onConnect={onConnect} onInit={setRfInstance} fitView
            snapToGrid={preferences.snapToGrid} snapGrid={[SNAP_GRID, SNAP_GRID]}
            onDragOver={onCanvasDragOver} onDrop={onCanvasDrop}
            deleteKeyCode={null} selectionKeyCode="Shift" multiSelectionKeyCode={["Meta", "Control"]}
            onEdgeDoubleClick={onEdgeDoubleClick}
            connectionLineType="smoothstep"
            defaultEdgeOptions={{ type: "smoothstep", animated: false, style: { strokeWidth: 1.5, stroke: `${T.blue}cc` } }}>
            {preferences.showGrid
              ? <Background id="grid-lines" color={T.border1} gap={GRID} variant="lines" lineWidth={1} style={{ opacity: 0.5 }} />
              : <Background color={T.border1} gap={24} variant="dots" style={{ opacity: 0.35 }} />}
          </ReactFlow>)}
        evidence={(<BottomPanel
        showBottomPanel={showBottomPanel} setShowBottomPanel={setShowBottomPanel}
        bottomPanelHeight={bottomPanelHeight} setBottomPanelHeight={height => {setBottomPanelHeight(height);updatePreferences({bottomHeight:height});}}
        activeTab={activeTab} setActiveTab={setActiveTab}
        verilogFiles={verilogFiles} activeRtlFile={activeRtlFile} setActiveRtlFile={setActiveRtlFile}
        testbenchCode={testbenchCode}
        tbSteps={tbSteps} setTbSteps={setTbSteps}
        tbConfig={tbConfig} updateTbConfig={updateTbConfig} tbConfigDirty={tbConfigDirty}
        nodes={nodes}
        drcLogs={drcLogs}
        verifyHistory={verifyHistory} verifyLoading={verifyLoading} verifyAutoLoading={verifyAutoLoading}
        verifyExpanded={verifyExpanded} setVerifyExpanded={setVerifyExpanded}
        verifyRandomWarning={verifyRandomWarning} setVerifyRandomWarning={setVerifyRandomWarning}
        verifyIntent={verifyIntent} setVerifyIntent={setVerifyIntent}
        runVerification={runVerification} runAutoVerification={runAutoVerification}
        setCurrentPage={setCurrentPage}
        onRevealObject={revealNode}
      />)}
        waveform={(showWaveform && simulationResult && (
        <WaveformViewer
          key={simulationResult._runKey ?? simulationResult.run_id ?? simulationResult.timestamp ?? "waveform"}
          data={simulationResult}
          waveformHeight={waveformHeight}
          setWaveformHeight={setWaveformHeight}
          onClose={() => setShowWaveform(false)}
        />
      ))}
        copilot={(<AiSidebar embedded
        isOpen={isAiOpen} onClose={() => setIsAiOpen(false)}
        chatHistory={chatHistory} setChatHistory={setChatHistory}
        promptValue={promptValue} setPromptValue={setPromptValue}
        aiLoading={aiLoading} setAiLoading={setAiLoading}
        aiMode={aiMode} setAiMode={setAiMode}
        nodes={nodes} edges={edges}
        hydrateNode={hydrateNode} setNodes={setNodes} setEdges={setEdges}
       
        byokKey={byokKey}
        _authHeaders={_authHeaders}
        onRtlAccepted={acceptAiRtl}
        onRtlCleared={artifacts.clearRtl}
        taskGate={{ begin: artifacts.beginProjectScoped, isLatest: artifacts.isProjectLatest }}
        setActiveRtlFile={setActiveRtlFile}
        setCanonicalIR={setCanonicalIR}
      />)}
      />

      {/* Modals */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} handleSignIn={handleSignIn} />
      <OnboardingModal showOnboarding={showOnboarding} onboardingData={onboardingData} setOnboardingData={setOnboardingData} onboardingSubmitting={onboardingSubmitting} setOnboardingSubmitting={setOnboardingSubmitting} user={user} setShowOnboarding={setShowOnboarding} />
      <CustomBlockModal
        isOpen={isCustomBlockOpen}
        onClose={() => setIsCustomBlockOpen(false)}
        onBlockSaved={(newBlock) => {
          setCustomBlocks(prev => [newBlock, ...prev]);
          showToast(`"${newBlock.name}" saved to My Blocks`, "success");
        }}
        _authHeaders={_authHeaders}
        API_BASE={API_BASE}
      />
      <ByokModal isOpen={isByokOpen} onClose={() => setIsByokOpen(false)} byokKey={byokKey} setByokKey={setByokKey} byokProvider={byokProvider} setByokProvider={setByokProvider} byokModel={byokModel} setByokModel={setByokModel} />
      <FeedbackModal isFeedbackOpen={isFeedbackOpen} setIsFeedbackOpen={setIsFeedbackOpen} feedbackRating={feedbackRating} setFeedbackRating={setFeedbackRating} feedbackText={feedbackText} setFeedbackText={setFeedbackText} feedbackTrigger={feedbackTrigger} feedbackSubmitting={feedbackSubmitting} setFeedbackSubmitting={setFeedbackSubmitting} feedbackWhatBuilding={feedbackWhatBuilding} setFeedbackWhatBuilding={setFeedbackWhatBuilding} feedbackAiAccuracy={feedbackAiAccuracy} setFeedbackAiAccuracy={setFeedbackAiAccuracy} feedbackBlockers={feedbackBlockers} setFeedbackBlockers={setFeedbackBlockers} feedbackWouldPay={feedbackWouldPay} setFeedbackWouldPay={setFeedbackWouldPay} user={user} showToast={showToast} />

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", bottom: "28px", left: "50%", transform: "translateX(-50%)", background: toast.type === "success" ? `${T.green}22` : toast.type === "error" ? `${T.red}22` : `${T.blue}22`, border: `1px solid ${toast.type === "success" ? T.green : toast.type === "error" ? T.red : T.blue}66`, borderRadius: T.r8, padding: "10px 20px", fontSize: "18px", fontWeight: "500", color: toast.type === "success" ? T.green : toast.type === "error" ? T.red : T.blue, fontFamily: T.fontUI, zIndex: 9999, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", backdropFilter: "blur(8px)", whiteSpace: "nowrap", animation: "fade-up 0.2s ease both" }}>
          {toast.type === "success" ? "✓  " : toast.type === "error" ? "✕  " : ""}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
