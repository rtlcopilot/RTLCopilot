import React from "react";
import { T } from "../constants";
import BrandMark from "../workbench/BrandMark";
import { API_BASE } from "../config";

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
);

const googleButtonStyle = { width: "100%", height: 42, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: "var(--raised)", border: "1px solid var(--strong)", borderRadius: 6, color: "var(--ink)", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const quietButtonStyle = { background: "none", border: "none", color: "var(--muted)", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: "8px 12px" };

export const AuthModal = ({ isOpen, onClose, handleSignIn }) => {
  if (!isOpen) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "color-mix(in srgb, var(--app) 72%, transparent)", backdropFilter: "blur(6px)", zIndex: 3000, display: "flex", justifyContent: "center", alignItems: "center", padding: 16 }}>
      <div role="dialog" aria-modal="true" aria-labelledby="auth-title"
        onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
        style={{ background: "var(--panel)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: 10, width: 400, maxWidth: "100%", padding: 28, boxShadow: "0 24px 60px rgba(0,0,0,0.28)" }}>
        <h2 id="auth-title" style={{ margin: 0, fontSize: 20, fontWeight: 650, letterSpacing: "-0.3px" }}>Sign in to RTLCopilot</h2>
        <p style={{ margin: "6px 0 22px", fontSize: 14, lineHeight: 1.5, color: "var(--muted)" }}>
          Save your designs to your account and open them from anywhere.
        </p>
        <button type="button" autoFocus onClick={handleSignIn} style={googleButtonStyle}>
          <GoogleMark /> Continue with Google
        </button>
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <button type="button" onClick={onClose} style={quietButtonStyle}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export const SignInGate = ({ onSignIn, onBack }) => (
  <div role="dialog" aria-modal="true" aria-labelledby="gate-title"
    style={{ position: "fixed", inset: 0, zIndex: 3000, background: "var(--app)", color: "var(--ink)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
    <div style={{ width: 360, maxWidth: "100%", textAlign: "center" }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
        <BrandMark size={34} />
        <span style={{ fontSize: 22, fontWeight: 650, letterSpacing: "-0.3px" }}>RTLCopilot</span>
      </div>
      <h1 id="gate-title" style={{ margin: 0, fontSize: 20, fontWeight: 650, letterSpacing: "-0.3px" }}>Sign in to open the canvas</h1>
      <p style={{ margin: "6px 0 24px", fontSize: 14, lineHeight: 1.5, color: "var(--muted)" }}>
        Your designs are saved to your account.
      </p>
      <button type="button" autoFocus onClick={onSignIn} style={googleButtonStyle}>
        <GoogleMark /> Continue with Google
      </button>
      <div style={{ marginTop: 10 }}>
        <button type="button" onClick={onBack} style={quietButtonStyle}>Back to home</button>
      </div>
    </div>
  </div>
);

const OB = {
  overlay: { position: "fixed", inset: 0, background: "color-mix(in srgb, var(--app) 72%, transparent)", backdropFilter: "blur(6px)", zIndex: 3000, display: "flex", justifyContent: "center", alignItems: "center", padding: 16 },
  dialog: { background: "var(--panel)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: 10, width: 480, maxWidth: "100%", maxHeight: "100%", overflowY: "auto", boxShadow: "0 24px 60px rgba(0,0,0,0.28)", accentColor: "var(--accent)" },
  label: { display: "block", fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 },
  input: { width: "100%", padding: "9px 11px", background: "var(--app)", border: "1px solid var(--strong)", borderRadius: 6, color: "var(--ink)", fontSize: 14, fontFamily: "inherit", outline: "none", boxSizing: "border-box" },
};
const ROLE_FIELDS = [
  { label: "Your name", key: "name", placeholder: "Ada Lovelace", autoComplete: "name" },
  { label: "Organization or college", key: "org", placeholder: "Your university or company", autoComplete: "organization" },
  { label: "Role", key: "jobTitle", placeholder: "VLSI engineer, student, researcher", autoComplete: "organization-title" },
];
const PURPOSES = ["Learning RTL", "Prototyping", "Teaching", "Research", "Production design", "Just exploring"];

export const OnboardingModal = ({ showOnboarding, onboardingData, setOnboardingData, onboardingSubmitting, setOnboardingSubmitting, user, setShowOnboarding }) => {
  if (!showOnboarding) return null;

  const handleSubmit = async () => {
    setOnboardingSubmitting(true);
    try {
      await fetch(`${API_BASE}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: 5,
          text: `Onboarding: name=${onboardingData.name}, org=${onboardingData.org}, title=${onboardingData.jobTitle}, purpose=${onboardingData.purpose}`,
          trigger: "onboarding",
          user_id: user?.id || null,
        }),
      });
      if (user?.id) localStorage.setItem(`rtl_onboarded_${user.id}`, "1");
    } catch (e) {
      console.error(e);
    } finally {
      setOnboardingSubmitting(false);
      setShowOnboarding(false);
    }
  };

  const selected = onboardingData.purpose ? onboardingData.purpose.split(",").map((p) => p.trim()).filter(Boolean) : [];
  const togglePurpose = (opt) => setOnboardingData((d) => {
    const cur = d.purpose ? d.purpose.split(",").map((p) => p.trim()).filter(Boolean) : [];
    return { ...d, purpose: (cur.includes(opt) ? cur.filter((p) => p !== opt) : [...cur, opt]).join(", ") };
  });

  return (
    <div style={OB.overlay}>
      <div role="dialog" aria-modal="true" aria-labelledby="onboarding-title" style={OB.dialog}
        onKeyDown={(e) => { if (e.key === "Escape") setShowOnboarding(false); }}>
        <div style={{ padding: "24px 26px 0" }}>
          <h2 id="onboarding-title" style={{ margin: 0, fontSize: 20, fontWeight: 650, letterSpacing: "-0.3px" }}>Welcome to RTLCopilot</h2>
          <p style={{ margin: "6px 0 20px", fontSize: 14, lineHeight: 1.5, color: "var(--muted)" }}>
            A few optional questions. They take about 30 seconds and help us build a better tool.
          </p>
        </div>
        <div style={{ padding: "0 26px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
          {ROLE_FIELDS.map((field, i) => (
            <div key={field.key}>
              <label htmlFor={`onboarding-${field.key}`} style={OB.label}>{field.label}</label>
              <input id={`onboarding-${field.key}`} autoFocus={i === 0} autoComplete={field.autoComplete}
                value={onboardingData[field.key]}
                onChange={(e) => setOnboardingData((d) => ({ ...d, [field.key]: e.target.value }))}
                placeholder={field.placeholder} style={OB.input}
                onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
                onBlur={(e) => (e.target.style.borderColor = "var(--strong)")} />
            </div>
          ))}

          <div role="group" aria-labelledby="onboarding-purpose">
            <div id="onboarding-purpose" style={{ ...OB.label, marginBottom: 8 }}>What will you use RTLCopilot for?</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {PURPOSES.map((opt) => {
                const on = selected.includes(opt);
                return (
                  <button key={opt} type="button" aria-pressed={on} onClick={() => togglePurpose(opt)}
                    style={{ padding: "6px 13px", borderRadius: 999, fontSize: 13, cursor: "pointer", fontFamily: "inherit",
                      background: on ? "color-mix(in srgb, var(--accent) 14%, transparent)" : "var(--app)",
                      border: `1px solid ${on ? "var(--accent)" : "var(--strong)"}`,
                      color: on ? "var(--accent-ink)" : "var(--ink)", fontWeight: on ? 600 : 400 }}>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button type="button" disabled={onboardingSubmitting} onClick={handleSubmit}
              style={{ flex: 1, height: 40, background: "var(--accent)", border: "1px solid var(--accent)", borderRadius: 6, cursor: onboardingSubmitting ? "not-allowed" : "pointer", opacity: onboardingSubmitting ? 0.7 : 1, fontSize: 14, fontWeight: 600, color: "#fff", fontFamily: "inherit" }}>
              {onboardingSubmitting ? "Saving…" : "Get started"}
            </button>
            <button type="button" onClick={() => setShowOnboarding(false)}
              style={{ height: 40, padding: "0 18px", background: "transparent", border: "1px solid var(--strong)", borderRadius: 6, cursor: "pointer", fontSize: 14, color: "var(--ink)", fontFamily: "inherit" }}>
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export const FeedbackModal = ({
  isFeedbackOpen, setIsFeedbackOpen,
  feedbackRating, setFeedbackRating,
  feedbackText, setFeedbackText,
  feedbackTrigger,
  feedbackSubmitting, setFeedbackSubmitting,
  feedbackWhatBuilding, setFeedbackWhatBuilding,
  feedbackAiAccuracy, setFeedbackAiAccuracy,
  feedbackBlockers, setFeedbackBlockers,
  feedbackWouldPay, setFeedbackWouldPay,
  user, showToast,
}) => {
  if (!isFeedbackOpen) return null;

  const handleSubmit = async () => {
    setFeedbackSubmitting(true);
    try {
      await fetch(`${API_BASE}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: feedbackRating,
          text: [
            feedbackText,
            feedbackWhatBuilding ? `Building: ${feedbackWhatBuilding}` : "",
            feedbackAiAccuracy   ? `AI accuracy: ${feedbackAiAccuracy}` : "",
            feedbackBlockers.length ? `Blockers: ${feedbackBlockers.join(", ")}` : "",
            feedbackWouldPay     ? `Would pay: ${feedbackWouldPay}` : "",
          ].filter(Boolean).join(" | "),
          trigger: feedbackTrigger,
          user_id: user?.id || null,
        }),
      });
      setIsFeedbackOpen(false);
      setFeedbackWhatBuilding(""); setFeedbackAiAccuracy("");
      setFeedbackBlockers([]); setFeedbackWouldPay("");
      showToast("Thanks for your feedback!", "success");
    } catch (e) {
      setIsFeedbackOpen(false);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,8,15,0.85)", backdropFilter: "blur(8px)", zIndex: 3000, display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div style={{ background: T.bg3, border: `1px solid ${T.border1}`, borderRadius: T.r12, width: "440px", padding: "24px", boxShadow: "0 24px 60px rgba(0,0,0,0.7)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: T.textPrimary }}>Quick Feedback</div>
          <button onClick={() => setIsFeedbackOpen(false)} style={{ background: "none", border: "none", color: T.textMuted, fontSize: "18px", cursor: "pointer" }}>×</button>
        </div>

        {/* Star rating */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} onClick={() => setFeedbackRating(star)}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: "24px", color: star <= feedbackRating ? T.amber : T.border2, transition: "color 0.1s" }}>
              ★
            </button>
          ))}
        </div>

        <textarea value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)}
          placeholder="What's working? What could be better?"
          style={{ width: "100%", height: "80px", padding: "10px 12px", background: T.bg2, border: `1px solid ${T.border2}`, borderRadius: T.r6, color: T.textPrimary, fontSize: "13px", fontFamily: T.fontUI, resize: "none", outline: "none", marginBottom: "12px", boxSizing: "border-box" }} />

        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={handleSubmit} disabled={feedbackRating === 0 || feedbackSubmitting}
            style={{ flex: 1, height: "34px", background: feedbackRating > 0 ? `${T.blue}22` : T.bg2, border: `1px solid ${feedbackRating > 0 ? T.blue + "55" : T.border2}`, borderRadius: T.r6, cursor: feedbackRating > 0 ? "pointer" : "not-allowed", fontSize: "12px", fontWeight: "600", color: feedbackRating > 0 ? T.blue : T.textMuted, transition: "all 0.15s" }}>
            {feedbackSubmitting ? "Sending…" : "Send Feedback"}
          </button>
          <button onClick={() => setIsFeedbackOpen(false)}
            style={{ height: "34px", padding: "0 14px", background: "none", border: `1px solid ${T.border2}`, borderRadius: T.r6, cursor: "pointer", fontSize: "12px", color: T.textMuted }}>
            Skip
          </button>
        </div>
      </div>
    </div>
  );
};

const PROVIDER_MODELS = {
  openai: [
    { value: "gpt-4o-mini",       label: "GPT-4o mini (fast, cheap)"   },
    { value: "gpt-4o",            label: "GPT-4o (most capable)"        },
    { value: "gpt-4-turbo",       label: "GPT-4 Turbo"                  },
    { value: "custom",            label: "Enter model name below"       },
  ],
  // Groq retired the Llama chat models on 2026-06-17 (llama-3.3-70b-versatile,
  // llama-3.1-8b-instant) along with qwen3-32b and llama-4-scout. A retired ID
  // returns a fast 404 "model does not exist", which reads like an outage.
  groq: [
    { value: "openai/gpt-oss-120b",  label: "GPT-OSS 120B (recommended)" },
    { value: "openai/gpt-oss-20b",   label: "GPT-OSS 20B (fastest)"      },
    { value: "qwen/qwen3.6-27b",     label: "Qwen 3.6 27B"               },
    { value: "custom",               label: "Enter model name below"     },
  ],
  nvidia: [
    { value: "meta/llama-3.3-70b-instruct",   label: "Llama 3.3 70B Instruct (recommended)" },
    { value: "meta/llama-3.1-8b-instruct",    label: "Llama 3.1 8B Instruct (fastest)"      },
    { value: "mistralai/mistral-7b-instruct", label: "Mistral 7B Instruct"                  },
    { value: "google/gemma-2-9b-it",          label: "Gemma 2 9B"                           },
    { value: "microsoft/phi-3-mini-128k-instruct", label: "Phi-3 Mini"                      },
    { value: "deepseek-ai/deepseek-r1",       label: "DeepSeek R1"                          },
    { value: "qwen/qwen2.5-72b-instruct",     label: "Qwen 2.5 72B"                        },
    { value: "custom",                        label: "Enter model name below"              },
  ],
  local: [
    { value: "custom", label: "Enter model name below" },
  ],
};

const PROVIDER_META = {
  openai: { label: "OpenAI",       keyPlaceholder: "sk-proj-...",   keyHint: <>Get your key at <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" style={{color:"#60a5fa"}}>platform.openai.com/api-keys</a>. New accounts get free credit.</> },
  groq:   { label: "Groq",         keyPlaceholder: "gsk_...",       keyHint: <>Get a free key at <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{color:"#60a5fa"}}>console.groq.com/keys</a>. Groq has a generous free tier.</> },
  nvidia: { label: "NVIDIA NIM",   keyPlaceholder: "nvapi-...",     keyHint: <>Get free credits at <a href="https://build.nvidia.com" target="_blank" rel="noreferrer" style={{color:"#60a5fa"}}>build.nvidia.com</a>. Requires phone verification.</> },
  local:  { label: "Local (LM Studio / Ollama)", keyPlaceholder: "none required", keyHint: <>Point LM Studio or Ollama to <strong>localhost:1234</strong>. Enter any value for the key.</> },
};

export const ByokModal = ({ isOpen, onClose, byokKey, setByokKey, byokProvider, setByokProvider, byokModel, setByokModel }) => {
  if (!isOpen) return null;

  const models   = PROVIDER_MODELS[byokProvider] || PROVIDER_MODELS.openai;
  const meta     = PROVIDER_META[byokProvider]   || PROVIDER_META.openai;
  const isSaved  = !!localStorage.getItem("rtl_byok_key");
  const isLocal  = byokProvider === "local";
  // A typed model name is needed for `local`, and for any provider where the
  // user picked "custom" — hosted providers retire model IDs, so a hardcoded
  // list will always go stale and must never be the only way in.
  const isCustom = isLocal || byokModel === "custom";

  const handleProviderChange = (e) => {
    const prov = e.target.value;
    setByokProvider(prov);
    const firstModel = PROVIDER_MODELS[prov]?.[0]?.value || "";
    setByokModel(firstModel === "custom" ? "" : firstModel);
  };

  const handleSave = () => {
    const trimmedKey   = isLocal ? (byokKey.trim() || "local") : byokKey.trim();
    const trimmedModel = byokModel.trim();
    if (!isLocal && !trimmedKey) {
      alert("Please enter an API key.");
      return;
    }
    if (!trimmedModel || trimmedModel === "custom") {
      alert("Please select or enter a model.");
      return;
    }
    localStorage.setItem("rtl_byok_key",      trimmedKey);
    localStorage.setItem("rtl_byok_provider", byokProvider);
    localStorage.setItem("rtl_byok_model",    trimmedModel);
    setByokKey(trimmedKey);
    onClose();
  };

  const handleClear = () => {
    localStorage.removeItem("rtl_byok_key");
    localStorage.removeItem("rtl_byok_provider");
    localStorage.removeItem("rtl_byok_model");
    setByokKey("");
    setByokProvider("openai");
    setByokModel("");
    onClose();
  };

  const inputStyle = {
    width: "100%", padding: "9px 12px", background: T.bg0,
    border: `1px solid ${T.border2}`, borderRadius: T.r6,
    color: T.textPrimary, fontSize: "13px", fontFamily: T.fontUI,
    outline: "none", boxSizing: "border-box", marginBottom: "14px",
  };
  const labelStyle = {
    display: "block", fontSize: "12px", color: T.textMuted, fontFamily: T.fontUI,
    marginBottom: "6px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.05em",
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,8,15,0.82)", backdropFilter: "blur(8px)", zIndex: 2000, display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div style={{ background: T.bg3, border: `1px solid ${T.border1}`, borderRadius: T.r12, width: "480px", boxShadow: "0 24px 60px rgba(0,0,0,0.6)", overflow: "hidden" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", background: T.bg2, borderBottom: `1px solid ${T.border0}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "18px" }}>🔑</span>
            <span style={{ fontSize: "16px", fontWeight: "600", color: T.textPrimary, fontFamily: T.fontUI }}>Use Your Own API Key</span>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: T.textMuted, fontSize: "20px", lineHeight: 1 }}>✕</button>
        </div>

        {/* Body */}
        <div style={{ padding: "20px" }}>
          <p style={{ fontSize: "13px", color: T.textSecondary, fontFamily: T.fontUI, lineHeight: "1.6", marginBottom: "16px" }}>
            Use your own API key and quota instead of purchasing credits. Your key is stored only in your browser.
          </p>

          {isSaved && (
            <div style={{ background: `${T.green}18`, border: `1px solid ${T.green}44`, borderRadius: T.r6, padding: "8px 12px", marginBottom: "14px", fontSize: "12px", color: T.green, fontFamily: T.fontUI }}>
              ✓ API key active — credits will not be deducted for AI features
            </div>
          )}

          {/* Provider dropdown */}
          <label style={labelStyle}>Provider</label>
          <select value={byokProvider} onChange={handleProviderChange}
            style={{ ...inputStyle, cursor: "pointer" }}
            onFocus={(e) => (e.target.style.borderColor = `${T.blue}66`)}
            onBlur={(e)  => (e.target.style.borderColor = T.border2)}>
            <option value="openai">OpenAI</option>
            <option value="groq">Groq — Free tier</option>
            <option value="nvidia">NVIDIA NIM — Free credits</option>
            <option value="local">Local (LM Studio / Ollama)</option>
          </select>

          {/* Model dropdown */}
          <label style={labelStyle}>Model</label>
          {isCustom ? (
            <input type="text" value={byokModel === "custom" ? "" : byokModel}
              onChange={(e) => setByokModel(e.target.value)}
              placeholder={isLocal ? "e.g. qwen2.5-coder-7b-instruct"
                                   : "exact model ID from your provider"}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = `${T.blue}66`)}
              onBlur={(e)  => (e.target.style.borderColor = T.border2)} />
          ) : (
            <select value={byokModel} onChange={(e) => setByokModel(e.target.value)}
              style={{ ...inputStyle, cursor: "pointer" }}
              onFocus={(e) => (e.target.style.borderColor = `${T.blue}66`)}
              onBlur={(e)  => (e.target.style.borderColor = T.border2)}>
              {models.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          )}

          {/* API Key input */}
          <label style={labelStyle}>API Key</label>
          <input type="password" value={byokKey} onChange={(e) => setByokKey(e.target.value)}
            placeholder={meta.keyPlaceholder}
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = `${T.blue}66`)}
            onBlur={(e)  => (e.target.style.borderColor = T.border2)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }} />
          <p style={{ fontSize: "11px", color: T.textMuted, fontFamily: T.fontUI, marginBottom: "18px" }}>
            {meta.keyHint}
          </p>

          {/* Buttons */}
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={handleSave} style={{ flex: 1, height: "36px", background: `${T.blue}22`, border: `1px solid ${T.blue}55`, borderRadius: T.r6, color: T.blue, fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: T.fontUI }}>
              Save
            </button>
            {isSaved && (
              <button onClick={handleClear} style={{ height: "36px", padding: "0 16px", background: `${T.red}18`, border: `1px solid ${T.red}44`, borderRadius: T.r6, color: T.red, fontSize: "13px", fontWeight: "600", cursor: "pointer", fontFamily: T.fontUI }}>
                Remove Key
              </button>
            )}
            <button onClick={onClose} style={{ height: "36px", padding: "0 16px", background: "none", border: `1px solid ${T.border2}`, borderRadius: T.r6, color: T.textMuted, fontSize: "13px", cursor: "pointer", fontFamily: T.fontUI }}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};