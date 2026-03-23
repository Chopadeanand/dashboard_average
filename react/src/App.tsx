// src/App.tsx
import React, { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine, Cell
} from "recharts";
import { api, Month, DashboardData } from "./services/api";

// ── palette ───────────────────────────────────────────────────────────────────
const C = {
  bg:      "#080E1A",
  card:    "#0D1628",
  border:  "#1A2744",
  accent:  "#0F3460",
  teal:    "#00C9FF",
  pink:    "#E94560",
  green:   "#06D6A0",
  amber:   "#F5A623",
  purple:  "#7B61FF",
  coral:   "#FF6B6B",
  cyan:    "#4ECDC4",
  text:    "#E8EAF0",
  muted:   "#6B7A99",
};

const CAT_COLORS = [C.teal, C.pink, C.green, C.amber, C.purple, C.coral, C.cyan];

// ── custom tooltip ─────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#0D1628", border: `1px solid ${C.border}`,
      borderRadius: 10, padding: "10px 14px", fontSize: 12,
    }}>
      <p style={{ color: C.muted, marginBottom: 6, fontWeight: 600 }}>{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />
          <span style={{ color: C.text }}>{p.name}:</span>
          <span style={{ color: p.color, fontWeight: 700 }}>{Number(p.value).toFixed(3)}</span>
        </div>
      ))}
    </div>
  );
};

// ── stat card ──────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = C.teal }: {
  label: string; value: string; sub?: string; color?: string;
}) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 14, padding: "18px 22px",
      borderTop: `3px solid ${color}`,
      flex: 1, minWidth: 140,
    }}>
      <div style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 8 }}>
        {label}
      </div>
      <div style={{ color, fontSize: 26, fontWeight: 800, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ color: C.muted, fontSize: 11, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

// ── section header ─────────────────────────────────────────────────────────────
function SectionHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 4, height: 20, borderRadius: 2, background: C.teal }} />
        <h2 style={{ color: C.text, fontSize: 15, fontWeight: 700, margin: 0 }}>{title}</h2>
      </div>
      {sub && <p style={{ color: C.muted, fontSize: 12, margin: "4px 0 0 14px" }}>{sub}</p>}
    </div>
  );
}

// ── chart card ─────────────────────────────────────────────────────────────────
function ChartCard({ children, title, sub, style = {} }: {
  children: React.ReactNode; title: string; sub?: string; style?: React.CSSProperties;
}) {
  return (
    <div style={{
      background: C.card, border: `1px solid ${C.border}`,
      borderRadius: 16, padding: "22px 24px", ...style,
    }}>
      <SectionHeader title={title} sub={sub} />
      {children}
    </div>
  );
}

// ── custom select ──────────────────────────────────────────────────────────────
function Select({ value, options, onChange, placeholder }: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = options.filter(o =>
    o.label.toLowerCase().includes(search.toLowerCase())
  );
  const selected = options.find(o => o.value === value);

  return (
    <div style={{ position: "relative" }}>
      <button onClick={() => setOpen(p => !p)} style={{
        width: "100%", display: "flex", alignItems: "center",
        justifyContent: "space-between", gap: 8,
        background: C.accent, border: `1px solid ${C.border}`,
        borderRadius: 10, padding: "10px 14px",
        color: selected ? C.text : C.muted,
        fontSize: 13, fontWeight: selected ? 700 : 400,
        cursor: "pointer", transition: "border-color 0.2s",
      }}
        onMouseEnter={e => (e.currentTarget.style.borderColor = C.teal)}
        onMouseLeave={e => (e.currentTarget.style.borderColor = C.border)}
      >
        <span>{selected?.label ?? placeholder}</span>
        <span style={{ color: C.teal, fontSize: 10, transition: "transform 0.2s",
          transform: open ? "rotate(180deg)" : "none" }}>▼</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", zIndex: 100, width: "100%", marginTop: 4,
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 12, overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}>
          <div style={{ padding: 8, borderBottom: `1px solid ${C.border}` }}>
            <input
              autoFocus value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search…"
              style={{
                width: "100%", background: C.bg, border: `1px solid ${C.border}`,
                borderRadius: 8, padding: "6px 10px", color: C.text, fontSize: 12,
                outline: "none", boxSizing: "border-box",
              }}
            />
          </div>
          <div style={{ maxHeight: 200, overflowY: "auto" }}>
            {filtered.map(opt => (
              <button key={opt.value} onClick={() => { onChange(opt.value); setOpen(false); setSearch(""); }}
                style={{
                  width: "100%", textAlign: "left", padding: "10px 14px",
                  background: opt.value === value ? C.accent : "transparent",
                  color: opt.value === value ? C.teal : C.text,
                  fontSize: 13, cursor: "pointer", border: "none",
                  borderLeft: opt.value === value ? `3px solid ${C.pink}` : "3px solid transparent",
                  transition: "all 0.15s",
                }}
                onMouseEnter={e => { if (opt.value !== value) e.currentTarget.style.background = "#1A2744"; }}
                onMouseLeave={e => { if (opt.value !== value) e.currentTarget.style.background = "transparent"; }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── category table ─────────────────────────────────────────────────────────────
function CategoryTable({ data, months }: { data: DashboardData["categoryData"]; months: string[] }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${C.border}` }}>
            <th style={{ textAlign: "left", padding: "8px 12px", color: C.muted, fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>Category</th>
            {months.map(m => (
              <th key={m} colSpan={2} style={{ textAlign: "center", padding: "8px 12px", color: C.muted, fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>{m}</th>
            ))}
            <th style={{ textAlign: "center", padding: "8px 12px", color: C.muted, fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em" }}>Trend</th>
          </tr>
          <tr style={{ borderBottom: `1px solid ${C.border}` }}>
            <th style={{ padding: "4px 12px" }} />
            {months.map(m => (
              <React.Fragment key={m}>
                <th key={`${m}-spv`} style={{ textAlign: "center", padding: "4px 8px", color: C.teal, fontSize: 10 }}>SPV</th>
                <th key={`${m}-ho`} style={{ textAlign: "center", padding: "4px 8px", color: C.pink, fontSize: 10 }}>HO</th>
              </React.Fragment>
            ))}
            <th style={{ padding: "4px 12px" }} />
          </tr>
        </thead>
        <tbody>
          {data.map((cat, i) => {
            const spvTrend = cat.spv.length >= 2 ? cat.spv[cat.spv.length - 1] - cat.spv[0] : 0;
            const trendColor = spvTrend > 0 ? C.green : spvTrend < 0 ? C.pink : C.muted;
            const trendIcon = spvTrend > 0 ? "▲" : spvTrend < 0 ? "▼" : "─";
            return (
              <tr key={cat.category} style={{
                borderBottom: `1px solid ${C.border}`,
                background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                transition: "background 0.15s",
              }}
                onMouseEnter={e => (e.currentTarget.style.background = "rgba(0,201,255,0.05)")}
                onMouseLeave={e => (e.currentTarget.style.background = i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)")}
              >
                <td style={{ padding: "10px 12px", color: C.text, fontWeight: 600 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: CAT_COLORS[i % CAT_COLORS.length], flexShrink: 0 }} />
                    {cat.category}
                  </div>
                </td>
                {cat.spv.map((spv, mi) => (
                  <React.Fragment key={mi}>
                    <td style={{ textAlign: "center", padding: "10px 8px", color: C.teal, fontFamily: "monospace" }}>{spv.toFixed(2)}</td>
                    <td style={{ textAlign: "center", padding: "10px 8px", color: C.pink, fontFamily: "monospace" }}>{(cat.ho[mi] ?? 0).toFixed(2)}</td>
                  </React.Fragment>
                ))}
                <td style={{ textAlign: "center", padding: "10px 12px", color: trendColor, fontWeight: 800, fontSize: 14 }}>
                  {trendIcon} <span style={{ fontSize: 10, fontFamily: "monospace" }}>{Math.abs(spvTrend).toFixed(3)}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── main app ───────────────────────────────────────────────────────────────────
export default function App() {
  const [projects, setProjects] = useState<string[]>([]);
  const [months, setMonths] = useState<Month[]>([]);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [project, setProject] = useState("");
  const [fromMonth, setFromMonth] = useState("");
  const [toMonth, setToMonth] = useState("");

  const [data, setData] = useState<DashboardData | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [genMsg, setGenMsg] = useState("");
  const [genOk, setGenOk] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");

  // ── load on mount ────────────────────────────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const [pRes, mRes] = await Promise.all([api.getProjects(), api.getMonths()]);
        setProjects(pRes.projects);
        setMonths(mRes.months);
        if (pRes.projects.length > 0) setProject(pRes.projects[0]);
        if (mRes.months.length >= 3) {
          setFromMonth(mRes.months[mRes.months.length - 3].value);
          setToMonth(mRes.months[mRes.months.length - 1].value);
        }
      } catch (e: any) {
        setLoadError(e.message);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  // ── live fetch when filters change ───────────────────────────────────────────
  useEffect(() => {
    if (!project || !fromMonth || !toMonth) return;
    const fi = months.findIndex(m => m.value === fromMonth);
    const ti = months.findIndex(m => m.value === toMonth);
    if (ti - fi + 1 !== 3) return;

    setIsFetching(true);
    setFetchError("");
    setGenOk(false);

    api.getDashboardData(project, fromMonth, toMonth)
      .then(setData)
      .catch(e => setFetchError(e.message))
      .finally(() => setIsFetching(false));
  }, [project, fromMonth, toMonth, months]);

  // ── derived chart data ────────────────────────────────────────────────────────
  const overallLineData = data
    ? data.months.map((m, i) => ({
        month: m,
        SPV: data.overall.spv[i],
        HO: data.overall.ho[i],
      }))
    : [];

  const categoryLineData = data
    ? data.months.map((m, i) => {
        const row: any = { month: m };
        data.categoryData.forEach(cat => {
          row[cat.category] = cat.spv[i] ?? 0;
        });
        return row;
      })
    : [];

  const barData = data
    ? data.categoryData.map((cat, i) => ({
        name: cat.category.replace("Road Signage and Furniture", "Road Signage").replace("Project Facilities", "Proj. Facilities"),
        SPV: cat.spv[cat.spv.length - 1] ?? 0,
        HO: cat.ho[cat.ho.length - 1] ?? 0,
        color: CAT_COLORS[i % CAT_COLORS.length],
      }))
    : [];

  const divergenceData = data
    ? data.categoryData.map((cat, i) => {
        const spv = cat.spv[cat.spv.length - 1] ?? 0;
        const ho = cat.ho[cat.ho.length - 1] ?? 0;
        return {
          name: cat.category.replace("Road Signage and Furniture", "Road Signage").replace("Project Facilities", "Proj. Facilities"),
          diff: parseFloat((spv - ho).toFixed(3)),
          color: spv >= ho ? C.green : C.pink,
        };
      })
    : [];

  const monthOptions = months.map(m => ({ value: m.value, label: m.label }));
  const projectOptions = projects.map(p => ({ value: p, label: p }));

  const fi = months.findIndex(m => m.value === fromMonth);
  const ti = months.findIndex(m => m.value === toMonth);
  const monthCount = fi >= 0 && ti >= 0 ? ti - fi + 1 : 0;
  const validRange = monthCount === 3;

  // ── generate PDF ──────────────────────────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!project || !validRange || isGenerating) return;
    setIsGenerating(true);
    setGenMsg("Building PDF…");
    setGenOk(false);
    try {
      const res = await api.generate(project, fromMonth, toMonth);
      setGenOk(true);
      setGenMsg("PDF ready!");
      setDownloadUrl(api.downloadUrl(res.file));
      window.open(api.downloadUrl(res.file), "_blank");
    } catch (e: any) {
      setGenMsg("Error: " + e.message);
    } finally {
      setIsGenerating(false);
    }
  }, [project, fromMonth, toMonth, validRange, isGenerating]);

  // ── overall change ────────────────────────────────────────────────────────────
  const spvChange = data && data.overall.spv.length >= 2
    ? (data.overall.spv[data.overall.spv.length - 1] - data.overall.spv[0]).toFixed(3)
    : null;
  const hoChange = data && data.overall.ho.length >= 2
    ? (data.overall.ho[data.overall.ho.length - 1] - data.overall.ho[0]).toFixed(3)
    : null;

  return (
    <div className="dashboard-root" style={{
      minHeight: "100vh",
      background: C.bg,
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
      color: C.text,
      width: "100vw",
      maxWidth: "100vw",
      overflowX: "hidden",
    }}>
      {/* ── top nav ─────────────────────────────────────────────────── */}
      <div style={{
        background: C.card, borderBottom: `1px solid ${C.border}`,
        padding: "0 32px", display: "flex", alignItems: "center",
        height: 60, position: "sticky", top: 0, zIndex: 50,
        backdropFilter: "blur(10px)",
        maxWidth: "100vw",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: `linear-gradient(135deg, ${C.pink}, ${C.purple})`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16,
          }}>📊</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.text }}>Average Trend Dashboard</div>
            <div style={{ fontSize: 10, color: C.muted }}>Infrastructure Analytics Platform</div>
          </div>
        </div>

        {/* ── filters ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginLeft: "auto" }}>
          {/* project */}
          <div style={{ width: 180 }}>
            <Select value={project} options={projectOptions}
              onChange={setProject} placeholder="Select project…" />
          </div>
          {/* from */}
          <div style={{ width: 130 }}>
            <Select value={fromMonth} options={monthOptions}
              onChange={setFromMonth} placeholder="From…" />
          </div>
          <span style={{ color: C.muted, fontSize: 12 }}>→</span>
          {/* to */}
          <div style={{ width: 130 }}>
            <Select value={toMonth} options={monthOptions}
              onChange={setToMonth} placeholder="To…" />
          </div>

          {/* range pill */}
          <div style={{
            padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 700,
            background: validRange ? `${C.green}20` : `${C.amber}20`,
            color: validRange ? C.green : C.amber,
            border: `1px solid ${validRange ? C.green : C.amber}40`,
          }}>
            {validRange ? "✔ 3 months" : `${monthCount}/3 months`}
          </div>

          {/* PDF button */}
          <button onClick={handleGenerate}
            disabled={!validRange || isGenerating || !data}
            style={{
              padding: "8px 18px", borderRadius: 10, fontSize: 12, fontWeight: 700,
              background: validRange && data ? C.pink : "#2A1520",
              color: validRange && data ? "white" : "#7A5060",
              border: "none", cursor: validRange && data ? "pointer" : "not-allowed",
              display: "flex", alignItems: "center", gap: 6,
              transition: "all 0.2s",
            }}
            onMouseEnter={e => { if (validRange && data) e.currentTarget.style.background = "#C0304A"; }}
            onMouseLeave={e => { if (validRange && data) e.currentTarget.style.background = C.pink; }}
          >
            {isGenerating ? "⏳ Building…" : "⬇ Export PDF"}
          </button>
        </div>
      </div>

      {/* ── main content ─────────────────────────────────────────────── */}
      <div style={{ padding: "28px 32px", maxWidth: "100%", margin: "0 auto" }}>

        {/* loading / error states */}
        {isLoading && (
          <div style={{ textAlign: "center", padding: 80, color: C.muted }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⟳</div>
            Loading data from output_master.xlsx…
          </div>
        )}
        {loadError && (
          <div style={{
            background: `${C.pink}15`, border: `1px solid ${C.pink}40`,
            borderRadius: 12, padding: 20, color: C.pink, marginBottom: 24,
          }}>
            ❌ {loadError} — Make sure output_master.xlsx is in your project folder and Flask API is running.
          </div>
        )}

        {/* fetching overlay */}
        {isFetching && (
          <div style={{
            position: "fixed", top: 60, left: 0, right: 0,
            height: 3, background: `linear-gradient(90deg, ${C.teal}, ${C.pink}, ${C.teal})`,
            backgroundSize: "200% 100%",
            animation: "shimmer 1.5s infinite",
            zIndex: 100,
          }} />
        )}

        {/* gen status */}
        {genMsg && (
          <div style={{
            background: genOk ? `${C.green}15` : `${C.amber}15`,
            border: `1px solid ${genOk ? C.green : C.amber}40`,
            borderRadius: 10, padding: "10px 16px", marginBottom: 20,
            display: "flex", alignItems: "center", gap: 10, fontSize: 13,
            color: genOk ? C.green : C.amber,
          }}>
            {genOk ? "✅" : "⏳"} {genMsg}
            {genOk && downloadUrl && (
              <a href={downloadUrl} target="_blank" rel="noreferrer"
                style={{ marginLeft: "auto", color: C.teal, fontSize: 12 }}>
                Download again ↗
              </a>
            )}
          </div>
        )}

        {data && !isFetching && (
          <>
            {/* ── KPI row ─────────────────────────────────────────────── */}
            <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
              <StatCard label="Project" value={data.project} color={C.teal} />
              <StatCard label="Total Records" value={data.totalRecords.toLocaleString()} color={C.purple} />
              <StatCard label="Categories" value={String(data.categories.length)} color={C.amber} />
              <StatCard
                label="SPV 3M Change"
                value={spvChange ? (Number(spvChange) >= 0 ? `+${spvChange}` : spvChange) : "—"}
                color={spvChange && Number(spvChange) >= 0 ? C.green : C.pink}
              />
              <StatCard
                label="HO 3M Change"
                value={hoChange ? (Number(hoChange) >= 0 ? `+${hoChange}` : hoChange) : "—"}
                color={hoChange && Number(hoChange) >= 0 ? C.green : C.pink}
              />
            </div>

            {/* ── overall trend + category line side by side ────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 20, marginBottom: 20 }}>
              <ChartCard title="Overall Rating Trend" sub="SPV vs HO across 3 months">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={overallLineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                    <XAxis dataKey="month" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={["auto", "auto"]} tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={45} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11, color: C.muted }} />
                    <Line type="monotone" dataKey="SPV" stroke={C.teal} strokeWidth={3}
                      dot={{ fill: C.teal, r: 5, strokeWidth: 2, stroke: C.bg }}
                      activeDot={{ r: 7, stroke: C.teal, strokeWidth: 2, fill: C.bg }} />
                    <Line type="monotone" dataKey="HO" stroke={C.pink} strokeWidth={3}
                      dot={{ fill: C.pink, r: 5, strokeWidth: 2, stroke: C.bg }}
                      activeDot={{ r: 7, stroke: C.pink, strokeWidth: 2, fill: C.bg }} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Category SPV Trend" sub="All categories across 3 months">
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={categoryLineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                    <XAxis dataKey="month" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={["auto", "auto"]} tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={45} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 10, color: C.muted }} />
                    {data.categoryData.map((cat, i) => (
                      <Line key={cat.category} type="monotone" dataKey={cat.category}
                        stroke={CAT_COLORS[i % CAT_COLORS.length]} strokeWidth={2}
                        dot={{ r: 4, fill: CAT_COLORS[i % CAT_COLORS.length], stroke: C.bg }}
                        activeDot={{ r: 6 }} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* ── bar chart + divergence side by side ────────────────── */}
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20, marginBottom: 20 }}>
              <ChartCard title="Category Rating Comparison" sub={`SPV vs HO — ${data.months[data.months.length - 1]}`}>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={barData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" height={50} />
                    <YAxis domain={[0, 11]} tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={35} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 11, color: C.muted }} />
                    <Bar dataKey="SPV" fill={C.teal} radius={[4, 4, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="HO" fill={C.pink} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="SPV vs HO Divergence" sub={`Latest month — green = SPV higher`}>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={divergenceData} layout="vertical" barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} horizontal={false} />
                    <XAxis type="number" tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickLine={false} width={90} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine x={0} stroke={C.border} strokeWidth={1.5} />
                    <Bar dataKey="diff" maxBarSize={18} radius={[0, 4, 4, 0]}>
                      {divergenceData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            {/* ── full category table ───────────────────────────────── */}
            <ChartCard title="Category Rating Summary" sub="SPV & HO ratings across all months with trend indicators">
              <CategoryTable data={data.categoryData} months={data.months} />
            </ChartCard>
          </>
        )}

        {!data && !isLoading && !isFetching && !loadError && (
          <div style={{ textAlign: "center", padding: 80, color: C.muted }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📊</div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Select a project and 3-month range</div>
            <div style={{ fontSize: 13 }}>Your interactive dashboard will appear here</div>
          </div>
        )}
      </div>

      <style>{`
        .dashboard-root {
          min-height: 100vh !important;
          width: 100% !important;
          font-size: 16px !important;
          display: block !important;
        }
        .dashboard-root * {
          font-size: revert !important;
        }
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: ${C.bg}; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
        body { margin: 0; }
      `}</style>
    </div>
  );
}