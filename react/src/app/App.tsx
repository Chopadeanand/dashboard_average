// src/App.tsx
import { useState, useRef, useCallback } from "react";

const BASE = "http://localhost:5000/api";

// ── types ─────────────────────────────────────────────────────────────────────
interface Month { value: string; label: string; }
type StepState = "idle" | "active" | "done" | "error";

// ── api calls ─────────────────────────────────────────────────────────────────
async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
async function apiPost<T>(url: string, body: object): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ── helpers ───────────────────────────────────────────────────────────────────
function getRange(months: Month[], from: string, to: string): number {
  const fi = months.findIndex(m => m.value === from);
  const ti = months.findIndex(m => m.value === to);
  return fi >= 0 && ti >= 0 ? ti - fi + 1 : 0;
}

// ── step badge ────────────────────────────────────────────────────────────────
function StepBadge({ n, state }: { n: number; state: StepState }) {
  if (state === "done")
    return <div style={badge("#06D6A0", "#0D1B2A")}>✓</div>;
  if (state === "active")
    return <div style={badge("#00B4D8", "#0D1B2A")}>{n}</div>;
  if (state === "error")
    return <div style={badge("#E94560", "#fff")}>{n}</div>;
  return <div style={{ ...badgeBase, border: "1px solid #2A3A5C", color: "#6B7A99" }}>{n}</div>;
}
const badgeBase: React.CSSProperties = {
  width: 24, height: 24, borderRadius: "50%",
  display: "flex", alignItems: "center", justifyContent: "center",
  fontSize: 11, fontWeight: 700, flexShrink: 0,
};
const badge = (bg: string, color: string): React.CSSProperties =>
  ({ ...badgeBase, background: bg, color });

// ── step card ─────────────────────────────────────────────────────────────────
function StepCard({ n, title, state, children }: {
  n: number; title: string; state: StepState; children: React.ReactNode;
}) {
  const borderColor =
    state === "done" ? "#06D6A0" :
    state === "active" ? "#00B4D8" :
    state === "error" ? "#E94560" : "#2A3A5C";
  return (
    <div style={{
      background: "#0D1628",
      border: "1px solid #1A2744",
      borderLeft: `4px solid ${borderColor}`,
      borderRadius: 14,
      padding: "20px 22px",
      transition: "border-color 0.3s",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <StepBadge n={n} state={state} />
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: "#00B4D8", textTransform: "uppercase" }}>
          Step {n}
        </span>
        <span style={{ fontSize: 10, letterSpacing: "0.08em", color: "#6B7A99", textTransform: "uppercase" }}>
          — {title}
        </span>
      </div>
      {children}
    </div>
  );
}

// ── dropdown ──────────────────────────────────────────────────────────────────
function Dropdown({ value, options, onChange, placeholder, searchable }: {
  value: string; options: { value: string; label: string }[];
  onChange: (v: string) => void; placeholder?: string; searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = options.find(o => o.value === value);
  const filtered = searchable
    ? options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()))
    : options;

  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => setOpen(p => !p)} style={{
        width: "100%", display: "flex", alignItems: "center",
        justifyContent: "space-between",
        background: "#0F3460", border: "1px solid #1A2744",
        borderRadius: 10, padding: "10px 14px",
        color: selected ? "#E8EAF0" : "#6B7A99",
        fontSize: 13, fontWeight: selected ? 700 : 400,
        cursor: "pointer",
      }}>
        <span>{selected?.label ?? placeholder ?? "Select…"}</span>
        <span style={{ color: "#00B4D8", fontSize: 10, transform: open ? "rotate(180deg)" : "none", transition: "0.2s" }}>▼</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", zIndex: 200, width: "100%", top: "calc(100% + 4px)",
          background: "#0D1628", border: "1px solid #1A2744",
          borderRadius: 12, overflow: "hidden",
          boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
        }}>
          {searchable && (
            <div style={{ padding: 8, borderBottom: "1px solid #1A2744" }}>
              <input autoFocus value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search…"
                style={{
                  width: "100%", background: "#080E1A", border: "1px solid #1A2744",
                  borderRadius: 8, padding: "6px 10px", color: "#E8EAF0",
                  fontSize: 12, outline: "none", boxSizing: "border-box",
                }} />
            </div>
          )}
          <div style={{ maxHeight: 220, overflowY: "auto" }}>
            {filtered.length === 0
              ? <div style={{ padding: "10px 14px", fontSize: 12, color: "#6B7A99" }}>No results</div>
              : filtered.map(opt => (
                <button key={opt.value} onClick={() => { onChange(opt.value); setOpen(false); setSearch(""); }}
                  style={{
                    width: "100%", textAlign: "left", padding: "10px 14px",
                    background: opt.value === value ? "#0F3460" : "transparent",
                    color: opt.value === value ? "#00B4D8" : "#E8EAF0",
                    fontSize: 13, cursor: "pointer", border: "none",
                    borderLeft: opt.value === value ? "3px solid #E94560" : "3px solid transparent",
                  }}>
                  {opt.label}
                </button>
              ))
            }
          </div>
        </div>
      )}
    </div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────────
export default function App() {
  const fileRef = useRef<HTMLInputElement>(null);

  // file state
  const [fileName, setFileName] = useState("");
  const [uploadedFile, setUploadedFile] = useState("");
  const [fileStatus, setFileStatus] = useState<"idle"|"loading"|"done"|"error">("idle");
  const [fileMsg, setFileMsg] = useState("");

  // data
  const [projects, setProjects] = useState<string[]>([]);
  const [months, setMonths] = useState<Month[]>([]);
  const [project, setProject] = useState("");
  const [fromMonth, setFromMonth] = useState("");
  const [toMonth, setToMonth] = useState("");

  // generate
  const [isGen, setIsGen] = useState(false);
  const [genStatus, setGenStatus] = useState<"idle"|"done"|"error">("idle");
  const [genMsg, setGenMsg] = useState("");
  const [dlUrl, setDlUrl] = useState("");

  // ── handle file ────────────────────────────────────────────────────────────
  const handleFile = useCallback(async (file: File) => {
    setFileName(file.name);
    setFileStatus("loading");
    setFileMsg("Loading file…");
    setProjects([]); setMonths([]);
    setProject(""); setFromMonth(""); setToMonth("");
    setGenStatus("idle"); setGenMsg("");

    // save to server via upload or just use filename
    // Since file is local, we pass the filename and server finds it
    const formData = new FormData();
    formData.append("file", file);

    try {
      // try upload endpoint first
      const res = await fetch(`${BASE}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUploadedFile(data.filename ?? file.name);
      setProjects(data.projects ?? []);
      setMonths(data.months?.map((m: any) =>
        typeof m === "string" ? { value: m, label: m } : m
      ) ?? []);

      if (data.projects?.length > 0) setProject(data.projects[0]);
      if (data.months?.length >= 3) {
        const ms = data.months;
        setFromMonth(typeof ms[ms.length-3] === "string" ? ms[ms.length-3] : ms[ms.length-3].value);
        setToMonth(typeof ms[ms.length-1] === "string" ? ms[ms.length-1] : ms[ms.length-1].value);
      }

      setFileStatus("done");
      setFileMsg(`✅ ${data.records?.toLocaleString() ?? ""} records · ${data.projects?.length ?? 0} projects · ${data.months?.length ?? 0} months`);
    } catch {
      // fallback: try to load from server by filename
      try {
        const [pRes, mRes] = await Promise.all([
          apiGet<any>(`${BASE}/projects?file=${encodeURIComponent(file.name)}`),
          apiGet<any>(`${BASE}/months?file=${encodeURIComponent(file.name)}`),
        ]);
        setUploadedFile(file.name);
        setProjects(pRes.projects ?? []);
        setMonths(mRes.months ?? []);
        if (pRes.projects?.length > 0) setProject(pRes.projects[0]);
        if (mRes.months?.length >= 3) {
          setFromMonth(mRes.months[mRes.months.length - 3].value);
          setToMonth(mRes.months[mRes.months.length - 1].value);
        }
        setFileStatus("done");
        setFileMsg(`✅ ${pRes.projects?.length ?? 0} projects · ${mRes.months?.length ?? 0} months loaded`);
      } catch (e2: any) {
        setFileStatus("error");
        setFileMsg(e2.message);
      }
    }
  }, []);

  // ── generate ───────────────────────────────────────────────────────────────
  const monthCount = getRange(months, fromMonth, toMonth);
  const canGen = !!project && monthCount === 3 && !isGen && fileStatus === "done";

  const handleGenerate = useCallback(async () => {
    if (!canGen) return;
    setIsGen(true); setGenMsg("Building dashboard…"); setGenStatus("idle");
    try {
      const res = await apiPost<any>(`${BASE}/dashboard/generate`, {
        project, fromMonth, toMonth, file: uploadedFile,
      });
      setGenStatus("done");
      setGenMsg("PDF ready! Download started.");
      const url = `http://localhost:5000${res.downloadUrl}`;
      setDlUrl(url);
      window.open(url, "_blank");
    } catch (e: any) {
      setGenStatus("error");
      setGenMsg(e.message);
    } finally {
      setIsGen(false);
    }
  }, [canGen, project, fromMonth, toMonth, uploadedFile]);

  // ── step states ───────────────────────────────────────────────────────────
  const s1: StepState = fileStatus === "done" ? "done" : fileStatus === "error" ? "error" : fileStatus === "loading" ? "active" : "idle";
  const s2: StepState = !projects.length ? "idle" : project ? "done" : "active";
  const s3: StepState = !months.length ? "idle" : monthCount === 3 ? "done" : "active";
  const s4: StepState = genStatus === "done" ? "done" : genStatus === "error" ? "error" : isGen ? "active" : "idle";

  const monthOpts = months.map(m => ({ value: m.value, label: m.label }));
  const projOpts  = projects.map(p => ({ value: p, label: p }));

  return (
    <div style={{
      minHeight: "100vh",
      width: "100vw",
      background: "#080E1A",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'Segoe UI', sans-serif",
      padding: "24px 16px",
      boxSizing: "border-box",
    }}>
      <div style={{ width: "100%", maxWidth: 560 }}>

        {/* header */}
        <div style={{
          background: "#0F3460",
          borderRadius: "16px 16px 0 0",
          padding: "16px 24px",
          display: "flex", alignItems: "center", gap: 12,
        }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #E94560, #7B61FF)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18,
          }}>📊</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#fff" }}>
              Average Trend Dashboard Generator
            </div>
            <div style={{ fontSize: 10, color: "#6B7A99" }}>
              Infrastructure Analytics · PDF Report
            </div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {["#E94560","#F5A623","#06D6A0"].map(c => (
              <div key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
            ))}
          </div>
        </div>

        {/* body */}
        <div style={{
          background: "#080E1A",
          border: "1px solid #1A2744",
          borderTop: "none",
          borderRadius: "0 0 16px 16px",
          padding: 20,
          display: "flex", flexDirection: "column", gap: 12,
        }}>

          {/* step 1 — file */}
          <StepCard n={1} title="Select Master Excel File" state={s1}>
            <div
              onClick={() => fileRef.current?.click()}
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if(f) handleFile(f); }}
              onDragOver={e => e.preventDefault()}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                background: "#080E1A", border: "1px dashed #1A2744",
                borderRadius: 10, padding: "12px 16px", cursor: "pointer",
              }}>
              <span style={{ fontSize: 18 }}>📁</span>
              <span style={{
                fontSize: 12, fontFamily: "monospace", color: fileName ? "#E8EAF0" : "#6B7A99",
                flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>
                {fileName || "Click or drag & drop your Excel file here"}
              </span>
              <span style={{
                fontSize: 11, fontWeight: 700, color: "#00B4D8",
                background: "#0F3460", padding: "6px 12px", borderRadius: 8, flexShrink: 0,
              }}>Browse…</span>
            </div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls"
              style={{ display: "none" }}
              onChange={e => { const f = e.target.files?.[0]; if(f) handleFile(f); }} />
            <div style={{
              marginTop: 8, fontSize: 11,
              color: s1 === "done" ? "#06D6A0" : s1 === "error" ? "#E94560" : s1 === "active" ? "#F5A623" : "#6B7A99",
            }}>
              {fileStatus === "loading" && <span style={{ marginRight: 6 }}>⟳</span>}
              {fileMsg || "Browse and select your master Excel file"}
            </div>
          </StepCard>

          {/* step 2 — project */}
          <StepCard n={2} title="Select Project" state={s2}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 12, color: "#6B7A99", flexShrink: 0, width: 56 }}>Project:</span>
              <div style={{ flex: 1 }}>
                <Dropdown value={project} options={projOpts}
                  onChange={setProject}
                  placeholder={projects.length ? "Choose a project…" : "Load a file first…"}
                  searchable />
              </div>
            </div>
          </StepCard>

          {/* step 3 — months */}
          <StepCard n={3} title="Select Month Range" state={s3}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: "#6B7A99", flexShrink: 0 }}>From:</span>
              <div style={{ width: 148 }}>
                <Dropdown value={fromMonth} options={monthOpts} onChange={setFromMonth} placeholder="Month…" />
              </div>
              <span style={{ color: "#6B7A99", fontSize: 14 }}>→</span>
              <span style={{ fontSize: 12, color: "#6B7A99", flexShrink: 0 }}>To:</span>
              <div style={{ width: 148 }}>
                <Dropdown value={toMonth} options={monthOpts} onChange={setToMonth} placeholder="Month…" />
              </div>
              <div style={{
                padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 700,
                background: monthCount === 3 ? "#06D6A020" : "#F5A62320",
                color: monthCount === 3 ? "#06D6A0" : "#F5A623",
                border: `1px solid ${monthCount === 3 ? "#06D6A040" : "#F5A62340"}`,
              }}>
                {monthCount === 3 ? "✔ 3 months" : monthCount > 0 ? `${monthCount}/3 months` : "— select months"}
              </div>
            </div>
          </StepCard>

          {/* step 4 — generate */}
          <StepCard n={4} title="Generate Dashboard PDF" state={s4}>
            <button onClick={handleGenerate} disabled={!canGen} style={{
              width: "100%", padding: "14px",
              borderRadius: 12, fontSize: 14, fontWeight: 800,
              background: canGen ? "#E94560" : "#2A1520",
              color: canGen ? "#fff" : "#7A5060",
              border: "none", cursor: canGen ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              transition: "all 0.2s",
            }}>
              {isGen
                ? <><span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span> Generating…</>
                : <><span>⬇</span> Generate Dashboard PDF</>
              }
            </button>

            {isGen && (
              <div style={{ marginTop: 10 }}>
                <div style={{ height: 3, background: "#1A2744", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{
                    height: "100%", borderRadius: 2,
                    background: "linear-gradient(90deg, #E94560, #00B4D8, #E94560)",
                    backgroundSize: "200% 100%",
                    animation: "shimmer 1.5s infinite",
                  }} />
                </div>
                <div style={{ textAlign: "center", fontSize: 11, color: "#6B7A99", marginTop: 6 }}>
                  {genMsg}
                </div>
              </div>
            )}

            {genStatus === "done" && (
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#06D6A0" }}>
                ✅ {genMsg}
                {dlUrl && (
                  <a href={dlUrl} target="_blank" rel="noreferrer"
                    style={{ marginLeft: "auto", color: "#00B4D8", fontSize: 11 }}>
                    Download again ↗
                  </a>
                )}
              </div>
            )}

            {genStatus === "error" && (
              <div style={{ marginTop: 10, fontSize: 12, color: "#E94560" }}>❌ {genMsg}</div>
            )}
          </StepCard>

        </div>

        {/* footer */}
        <div style={{ height: 4, background: "#E94560", borderRadius: "0 0 8px 8px" }} />
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        * { box-sizing: border-box; }
        body { margin: 0; }
      `}</style>
    </div>
  );
}