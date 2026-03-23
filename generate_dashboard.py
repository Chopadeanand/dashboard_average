#!/usr/bin/env python3
"""
Auto Average Trend Dashboard Generator
---------------------------------------
Usage:
    python generate_dashboard.py
    python generate_dashboard.py --file path/to/master.xlsx
    python generate_dashboard.py --file path/to/master.xlsx --project APEL

If --project is omitted, you'll be prompted with a list to choose from.
The script auto-detects the last 3 months from the latest data in the file.
Output PDF is saved to the same folder as the input file.
"""

import argparse
import sys
import os
import warnings
warnings.filterwarnings('ignore')

import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np
from io import BytesIO
from datetime import datetime

from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                 TableStyle, Image, PageBreak, HRFlowable)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT

# ── Palette ────────────────────────────────────────────────────────────────────
C_BG       = '#0D1B2A'
C_CARD     = '#16213E'
C_ACCENT   = '#0F3460'
C_RED      = '#E94560'
C_TEAL     = '#00B4D8'
C_GREEN    = '#06D6A0'
C_GOLD     = '#F5A623'
C_PURPLE   = '#533483'
C_TEXT     = '#E8E8F0'
C_MUTED    = '#9090B0'
C_GRID     = '#2A3A5C'
CAT_COLORS = [C_TEAL, C_RED, C_GREEN, C_GOLD, C_PURPLE, '#FF6B6B', '#4ECDC4']

RL_BG      = colors.HexColor(C_BG)
RL_CARD    = colors.HexColor(C_CARD)
RL_ACCENT  = colors.HexColor(C_ACCENT)
RL_RED     = colors.HexColor(C_RED)
RL_TEAL    = colors.HexColor(C_TEAL)
RL_GREEN   = colors.HexColor(C_GREEN)
RL_TEXT    = colors.HexColor(C_TEXT)
RL_MUTED   = colors.HexColor(C_MUTED)
RL_GRID    = colors.HexColor(C_GRID)
RL_WHITE   = colors.white

PAGE_W, PAGE_H = landscape(A4)

# ── Helpers ────────────────────────────────────────────────────────────────────
def fig_to_img(fig, w_cm, h_cm):
    buf = BytesIO()
    fig.savefig(buf, format='png', dpi=150, bbox_inches='tight',
                facecolor=fig.get_facecolor(), edgecolor='none')
    plt.close(fig)
    buf.seek(0)
    return Image(buf, width=w_cm*cm, height=h_cm*cm)

def rl_style(name, **kw):
    defaults = dict(fontName='Helvetica', textColor=RL_TEXT, fontSize=9)
    defaults.update(kw)
    return ParagraphStyle(name, **defaults)

def ax_dark(ax):
    ax.set_facecolor(C_BG)
    for spine in ax.spines.values():
        spine.set_edgecolor(C_GRID)
    ax.tick_params(colors=C_TEXT)
    ax.grid(axis='y', linestyle='--', alpha=0.2, color='#4A5A7A')

def short_cat(c):
    return c.replace(' and ', ' & ').replace('Project ', 'Proj.')[:15]

# ── Load & filter ──────────────────────────────────────────────────────────────

# Smart sheet picker
REQUIRED_COLS = {'Project Name', 'Category', 'SPV Final Rating', 'HO Final Rating', 'Month'}

def detect_sheet(file_path: str) -> str:
    """Return the first sheet that has all required columns, or raise a clear error."""
    xl = pd.ExcelFile(file_path)
    for name in xl.sheet_names:
        try:
            sample = pd.read_excel(xl, sheet_name=name, nrows=2)
            if REQUIRED_COLS.issubset(set(sample.columns)):
                return name
        except Exception:
            continue
    raise ValueError(
        f"No valid data sheet found in this file.\n\n"
        f"Sheets found: {', '.join(xl.sheet_names)}\n\n"
        f"Required columns: {', '.join(sorted(REQUIRED_COLS))}\n\n"
        "Please make sure you are selecting the correct master Excel file."
    )

def load_and_filter(file_path: str, project: str):
    print(f"\n📂 Loading: {file_path}")
    sheet = detect_sheet(file_path)
    df = pd.read_excel(file_path, sheet_name=sheet)
    df['Month'] = pd.to_datetime(df['Month'])

    # auto-detect last 3 months
    latest  = df['Month'].max()
    months  = sorted(df['Month'].unique())
    last3   = sorted(months)[-3:]

    # filter project + last 3 months
    mask = (df['Project Name'] == project) & (df['Month'].isin(last3))
    filtered = df[mask].copy()

    if filtered.empty:
        print(f"❌ No data found for project '{project}' in last 3 months.")
        sys.exit(1)

    print(f"✅ Project : {project}")
    print(f"✅ Months  : {[m.strftime('%b %Y') for m in last3]}")
    print(f"✅ Records : {len(filtered):,}")
    return filtered, last3

# ── Charts ─────────────────────────────────────────────────────────────────────
def chart_line_trend(cat_month, categories, month_labels):
    """Line trend for SPV & HO per category."""
    fig, axes = plt.subplots(1, 2, figsize=(16, 5.5), facecolor=C_BG)
    xs = list(range(len(month_labels)))

    for ax_i, (col, label) in enumerate([('SPV Final Rating','SPV Rating'),
                                          ('HO Final Rating', 'HO Rating')]):
        ax = axes[ax_i]
        ax_dark(ax)
        for i, cat in enumerate(categories):
            sub = cat_month[cat_month['Category'] == cat].sort_values('Month')
            vals = sub[col].values
            ax.plot(xs[:len(vals)], vals, marker='o', linewidth=2.2,
                    markersize=7, color=CAT_COLORS[i % len(CAT_COLORS)], label=cat, zorder=3)
            for x, y in zip(xs[:len(vals)], vals):
                ax.annotate(f'{y:.2f}', (x, y), textcoords='offset points',
                            xytext=(0, 8), ha='center', fontsize=7,
                            color=CAT_COLORS[i % len(CAT_COLORS)], fontweight='bold')

        # overall avg dashed
        overall = cat_month.groupby('Month')[col].mean().sort_index().values
        ax.plot(xs, overall, linestyle='--', linewidth=1.5,
                color='white', alpha=0.45, label='Overall Avg', zorder=2)

        ax.set_xticks(xs)
        ax.set_xticklabels(month_labels, color=C_TEXT, fontsize=9)
        ax.set_ylim(4.5, 11.2)
        ax.set_yticks([5, 6, 7, 8, 9, 10])
        ax.set_yticklabels(['5','6','7','8','9','10'], color=C_TEXT, fontsize=8)
        ax.set_title(f'{label} — Category Trend', color=C_TEXT, fontsize=11,
                     fontweight='bold', pad=10)
        ax.set_ylabel('Average Rating', color=C_MUTED, fontsize=8)

    handles = [mpatches.Patch(color=CAT_COLORS[i % len(CAT_COLORS)], label=cat)
               for i, cat in enumerate(categories)]
    handles += [plt.Line2D([0],[0], linestyle='--', color='white', alpha=0.45, label='Overall Avg')]
    fig.legend(handles=handles, loc='lower center', ncol=4, fontsize=8,
               facecolor=C_BG, edgecolor=C_GRID, labelcolor=C_TEXT,
               bbox_to_anchor=(0.5, -0.08))
    fig.tight_layout(rect=[0, 0.05, 1, 1])
    return fig_to_img(fig, 17, 7)

def chart_bar_monthly(cat_month, categories, month_labels, months):
    """Grouped bar per month."""
    fig, axes = plt.subplots(1, len(months), figsize=(16, 5), facecolor=C_BG, sharey=True)
    if len(months) == 1:
        axes = [axes]
    bar_w = 0.35

    for mi, (month, label) in enumerate(zip(months, month_labels)):
        ax = axes[mi]
        ax_dark(ax)
        sub = cat_month[cat_month['Month'] == month]
        xs  = np.arange(len(categories))

        def safe(col):
            return [float(sub[sub['Category']==c][col].values[0])
                    if len(sub[sub['Category']==c]) else 0 for c in categories]

        spv = safe('SPV Final Rating')
        ho  = safe('HO Final Rating')

        b1 = ax.bar(xs - bar_w/2, spv, bar_w, color=C_TEAL,  label='SPV', zorder=3)
        b2 = ax.bar(xs + bar_w/2, ho,  bar_w, color=C_RED,   label='HO',  zorder=3)

        for bar, val in zip(list(b1)+list(b2), spv+ho):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 0.05,
                    f'{val:.1f}', ha='center', va='bottom',
                    fontsize=6.5, color=C_TEXT, fontweight='bold')

        ax.set_xticks(xs)
        ax.set_xticklabels([short_cat(c) for c in categories],
                           rotation=35, ha='right', fontsize=7, color=C_TEXT)
        ax.set_ylim(0, 12)
        ax.set_yticks([2,4,6,8,10])
        ax.set_yticklabels(['2','4','6','8','10'], color=C_TEXT, fontsize=8)
        ax.set_title(label, color=C_TEXT, fontsize=10, fontweight='bold', pad=8)
        if mi == 0:
            ax.set_ylabel('Average Rating', color=C_MUTED, fontsize=8)
        ax.legend(fontsize=7, facecolor=C_BG, edgecolor=C_GRID,
                  labelcolor=C_TEXT, loc='lower right')

    fig.suptitle('Category-wise Ratings per Month (SPV vs HO)',
                 color=C_TEXT, fontsize=11, fontweight='bold', y=1.01)
    fig.tight_layout()
    return fig_to_img(fig, 17, 6)

def chart_divergence(cat_month, categories, month_labels, months):
    """SPV - HO divergence bars."""
    fig, axes = plt.subplots(1, len(months), figsize=(16, 4.5),
                             facecolor=C_BG, sharey=True)
    if len(months) == 1:
        axes = [axes]

    for mi, (month, label) in enumerate(zip(months, month_labels)):
        ax = axes[mi]
        ax_dark(ax)
        sub = cat_month[cat_month['Month'] == month]
        diffs = []
        for cat in categories:
            row = sub[sub['Category'] == cat]
            diffs.append(float(row['SPV Final Rating'].values[0]) -
                         float(row['HO Final Rating'].values[0])
                         if len(row) else 0)

        bar_colors = [C_GREEN if d >= 0 else C_RED for d in diffs]
        xs = np.arange(len(categories))
        bars = ax.bar(xs, diffs, color=bar_colors, zorder=3)
        for bar, val in zip(bars, diffs):
            off = 0.02 if val >= 0 else -0.07
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + off,
                    f'{val:+.2f}', ha='center', va='bottom',
                    fontsize=7.5, color=C_TEXT, fontweight='bold')

        ax.set_xticks(xs)
        ax.set_xticklabels([short_cat(c) for c in categories],
                           rotation=35, ha='right', fontsize=7, color=C_TEXT)
        ax.axhline(0, color='white', linewidth=0.8, alpha=0.4)
        ax.set_title(label, color=C_TEXT, fontsize=10, fontweight='bold', pad=8)
        if mi == 0:
            ax.set_ylabel('SPV − HO Diff', color=C_MUTED, fontsize=8)

    fig.legend(handles=[mpatches.Patch(color=C_GREEN, label='SPV > HO'),
                        mpatches.Patch(color=C_RED,   label='HO > SPV')],
               loc='upper right', fontsize=8, facecolor=C_BG,
               edgecolor=C_GRID, labelcolor=C_TEXT)
    fig.suptitle('SPV vs HO Divergence by Category',
                 color=C_TEXT, fontsize=11, fontweight='bold', y=1.01)
    fig.tight_layout()
    return fig_to_img(fig, 17, 5.5)

def chart_overall_trend(overall, month_labels):
    """Overall SPV & HO area trend."""
    fig, ax = plt.subplots(figsize=(8, 3.5), facecolor=C_BG)
    ax_dark(ax)
    xs  = list(range(len(month_labels)))
    spv = overall['SPV Final Rating'].values
    ho  = overall['HO Final Rating'].values

    ax.fill_between(xs, spv, alpha=0.15, color=C_TEAL)
    ax.fill_between(xs, ho,  alpha=0.15, color=C_RED)
    ax.plot(xs, spv, 'o-', color=C_TEAL, linewidth=2.5, markersize=9, label='SPV Avg', zorder=4)
    ax.plot(xs, ho,  's-', color=C_RED,  linewidth=2.5, markersize=9, label='HO Avg',  zorder=4)

    lo = min(spv.min(), ho.min())
    hi = max(spv.max(), ho.max())
    pad = max((hi - lo) * 0.4, 0.1)
    ax.set_ylim(lo - pad, hi + pad)

    for x, s, h in zip(xs, spv, ho):
        ax.annotate(f'{s:.3f}', (x, s), textcoords='offset points',
                    xytext=(-5, 10), color=C_TEAL, fontsize=8.5, fontweight='bold')
        ax.annotate(f'{h:.3f}', (x, h), textcoords='offset points',
                    xytext=(-5, -16), color=C_RED, fontsize=8.5, fontweight='bold')

    ax.set_xticks(xs)
    ax.set_xticklabels(month_labels, color=C_TEXT, fontsize=10)
    ax.set_title('Overall Average Rating Trend', color=C_TEXT,
                 fontsize=11, fontweight='bold', pad=10)
    ax.legend(fontsize=9, facecolor=C_BG, edgecolor=C_GRID, labelcolor=C_TEXT)
    fig.tight_layout()
    return fig_to_img(fig, 8.5, 4.5)

# ── Summary table data ─────────────────────────────────────────────────────────
def build_summary_rows(cat_month, categories, months):
    rows = []
    for cat in categories:
        sub = cat_month[cat_month['Category'] == cat].sort_values('Month')
        spv = [float(sub[sub['Month']==m]['SPV Final Rating'].values[0])
               if len(sub[sub['Month']==m]) else None for m in months]
        ho  = [float(sub[sub['Month']==m]['HO Final Rating'].values[0])
               if len(sub[sub['Month']==m]) else None for m in months]

        def trend(vals):
            v = [x for x in vals if x is not None]
            if len(v) < 2: return '─'
            return '▲' if v[-1] > v[0] else ('▼' if v[-1] < v[0] else '─')

        fmt = lambda v: f'{v:.2f}' if v is not None else '-'
        rows.append([cat] +
                    [fmt(v) for v in spv] + [trend(spv)] +
                    [fmt(v) for v in ho]  + [trend(ho)])
    return rows

# ── Page background ────────────────────────────────────────────────────────────
def draw_bg(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(RL_BG)
    canvas.rect(0, 0, PAGE_W, PAGE_H, fill=1, stroke=0)
    canvas.setFillColor(RL_ACCENT)
    canvas.rect(0, PAGE_H - 8, PAGE_W, 8, fill=1, stroke=0)
    canvas.setFillColor(RL_RED)
    canvas.rect(0, 0, PAGE_W, 4, fill=1, stroke=0)
    canvas.restoreState()

# ── Build PDF ──────────────────────────────────────────────────────────────────
def build_pdf(df, project, months, output_path):
    month_labels = [m.strftime('%b %Y') for m in months]
    categories   = sorted(df['Category'].unique())
    cat_month    = df.groupby(['Month','Category'])[['SPV Final Rating','HO Final Rating']].mean().reset_index()
    overall      = df.groupby('Month')[['SPV Final Rating','HO Final Rating']].mean().reset_index().sort_values('Month')

    doc = SimpleDocTemplate(output_path, pagesize=landscape(A4),
                            leftMargin=1.2*cm, rightMargin=1.2*cm,
                            topMargin=1.2*cm, bottomMargin=1.2*cm)

    title_s    = rl_style('T', fontName='Helvetica-Bold', fontSize=20,
                           textColor=RL_WHITE, alignment=TA_CENTER, spaceAfter=4)
    sub_s      = rl_style('S', fontSize=10, textColor=RL_MUTED,
                           alignment=TA_CENTER, spaceAfter=2)
    heading_s  = rl_style('H', fontName='Helvetica-Bold', fontSize=12,
                           textColor=RL_TEAL, spaceBefore=8, spaceAfter=4)
    note_s     = rl_style('N', fontSize=7.5, textColor=RL_MUTED)

    story = []

    # ── Page 1 ─────────────────────────────────────────────────────────────────
    story.append(Paragraph(f"Average Trend Dashboard — {project}", title_s))
    story.append(Paragraph(
        f"Category-wise Issue Rating Analysis &nbsp;|&nbsp; "
        f"Period: {month_labels[0]} – {month_labels[-1]}", sub_s))
    story.append(HRFlowable(width='100%', thickness=1,
                             color=colors.HexColor(C_ACCENT), spaceAfter=8))

    # KPI tiles
    spv_v = overall['SPV Final Rating'].values
    ho_v  = overall['HO Final Rating'].values
    d_spv = spv_v[-1] - spv_v[0]
    d_ho  = ho_v[-1]  - ho_v[0]

    def delta_str(d): return f'+{d:.3f}' if d >= 0 else f'{d:.3f}'

    kpi_data = [
        ['Project', 'Total Records', 'Categories', '3M SPV Change', '3M HO Change'],
        [project, f'{len(df):,}', str(len(categories)),
         delta_str(d_spv), delta_str(d_ho)],
    ]
    kpi_tbl = Table(kpi_data, colWidths=[PAGE_W*0.18]*5)
    kpi_tbl.setStyle(TableStyle([
        ('BACKGROUND',    (0,0), (-1,0), RL_ACCENT),
        ('BACKGROUND',    (0,1), (-1,1), RL_CARD),
        ('TEXTCOLOR',     (0,0), (-1,0), RL_WHITE),
        ('TEXTCOLOR',     (0,1), (-1,1), RL_TEAL),
        ('FONTNAME',      (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTNAME',      (0,1), (-1,1), 'Helvetica-Bold'),
        ('FONTSIZE',      (0,0), (-1,0), 9),
        ('FONTSIZE',      (0,1), (-1,1), 13),
        ('ALIGN',         (0,0), (-1,-1), 'CENTER'),
        ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
        ('GRID',          (0,0), (-1,-1), 0.5, RL_GRID),
        ('TOPPADDING',    (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(kpi_tbl)
    story.append(Spacer(1, 6))

    # Overall trend + rating table
    story.append(Paragraph("Overall Average Rating Trend", heading_s))
    ov_img = chart_overall_trend(overall, month_labels)

    # rating summary mini-table
    rt_data = [['Metric'] + month_labels + ['3M Change']]
    rt_data.append(['SPV Avg'] + [f'{v:.3f}' for v in spv_v] + [delta_str(d_spv)])
    rt_data.append(['HO Avg']  + [f'{v:.3f}' for v in ho_v]  + [delta_str(d_ho)])
    rt = Table(rt_data, colWidths=[3.0*cm] + [2.4*cm]*(len(months)+1))
    rt.setStyle(TableStyle([
        ('BACKGROUND',    (0,0), (-1,0), RL_ACCENT),
        ('BACKGROUND',    (0,1), (-1,-1), RL_CARD),
        ('TEXTCOLOR',     (0,0), (-1,0), RL_WHITE),
        ('TEXTCOLOR',     (1,1), (-2,-1), RL_TEAL),
        ('TEXTCOLOR',     (-1,1), (-1,-1), RL_GREEN),
        ('FONTNAME',      (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTNAME',      (-1,1), (-1,-1), 'Helvetica-Bold'),
        ('FONTSIZE',      (0,0), (-1,-1), 9),
        ('ALIGN',         (0,0), (-1,-1), 'CENTER'),
        ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
        ('GRID',          (0,0), (-1,-1), 0.5, RL_GRID),
        ('TOPPADDING',    (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
    ]))
    side = Table([[ov_img, rt]], colWidths=[9*cm, 14*cm])
    side.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('ALIGN',  (0,0), (-1,-1), 'CENTER'),
        ('LEFTPADDING',  (0,0), (-1,-1), 4),
        ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(side)
    story.append(PageBreak())

    # ── Page 2 ─────────────────────────────────────────────────────────────────
    story.append(Paragraph("Category-wise Rating Trend (3-Month View)", heading_s))
    story.append(chart_line_trend(cat_month, categories, month_labels))
    story.append(Spacer(1, 6))

    # Summary table
    story.append(Paragraph("Category Rating Summary Table", heading_s))
    hdr  = ['Category'] + [f'SPV {ml}' for ml in month_labels] + ['SPV Trend'] + \
                          [f'HO {ml}'  for ml in month_labels] + ['HO Trend']
    rows = build_summary_rows(cat_month, categories, months)
    tbl_data = [hdr] + rows
    n_months = len(months)
    col_ws = [5*cm] + [2.1*cm]*n_months + [1.8*cm] + [2.1*cm]*n_months + [1.8*cm]
    tbl = Table(tbl_data, colWidths=col_ws)

    cmds = [
        ('BACKGROUND',    (0,0), (-1,0),  RL_ACCENT),
        ('TEXTCOLOR',     (0,0), (-1,0),  RL_WHITE),
        ('FONTNAME',      (0,0), (-1,0),  'Helvetica-Bold'),
        ('FONTSIZE',      (0,0), (-1,0),  8),
        ('ALIGN',         (0,0), (-1,-1), 'CENTER'),
        ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
        ('GRID',          (0,0), (-1,-1), 0.4, RL_GRID),
        ('TOPPADDING',    (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('FONTSIZE',      (0,1), (-1,-1), 8.5),
        ('TEXTCOLOR',     (0,1), (0,-1),  colors.HexColor('#C0C8E0')),
        ('FONTNAME',      (0,1), (0,-1),  'Helvetica-Bold'),
    ]
    for i in range(1, len(tbl_data)):
        bg = RL_CARD if i % 2 == 0 else colors.HexColor('#1A2A40')
        cmds.append(('BACKGROUND', (0,i), (-1,i), bg))
        cmds.append(('TEXTCOLOR',  (1,i), (n_months,i),  RL_TEAL))
        cmds.append(('TEXTCOLOR',  (n_months+2,i), (2*n_months+1,i), RL_TEAL))
        for col_i, t_val in [(n_months+1, rows[i-1][n_months+1]),
                              (2*n_months+2, rows[i-1][2*n_months+2])]:
            tc = RL_GREEN if t_val == '▲' else (RL_RED if t_val == '▼' else RL_MUTED)
            cmds += [('TEXTCOLOR', (col_i,i), (col_i,i), tc),
                     ('FONTNAME',  (col_i,i), (col_i,i), 'Helvetica-Bold'),
                     ('FONTSIZE',  (col_i,i), (col_i,i), 12)]
    tbl.setStyle(TableStyle(cmds))
    story.append(tbl)
    story.append(PageBreak())

    # ── Page 3 ─────────────────────────────────────────────────────────────────
    story.append(Paragraph("Category-wise Average Ratings per Month (SPV vs HO)", heading_s))
    story.append(chart_bar_monthly(cat_month, categories, month_labels, months))
    story.append(Spacer(1, 8))

    story.append(Paragraph("SPV vs HO Rating Divergence by Category & Month", heading_s))
    story.append(chart_divergence(cat_month, categories, month_labels, months))
    story.append(Spacer(1, 8))

    story.append(Paragraph(
        f"Note: Ratings on a scale of 1–10. Data filtered for project '{project}' "
        f"over last 3 months ({', '.join(month_labels)}). "
        "SPV = Site Project Visit Rating | HO = Head Office Rating. "
        "Green bars = SPV > HO | Red bars = HO > SPV.",
        note_s))

    doc.build(story, onFirstPage=draw_bg, onLaterPages=draw_bg)
    print(f"\n✅ Dashboard saved → {output_path}\n")


# ── GUI ────────────────────────────────────────────────────────────────────────
def launch_gui():
    import tkinter as tk
    from tkinter import ttk, filedialog, messagebox

    BG     = '#0D1B2A'
    CARD   = '#16213E'
    ACCENT = '#0F3460'
    RED    = '#E94560'
    TEAL   = '#00B4D8'
    GREEN  = '#06D6A0'
    TEXT   = '#E8E8F0'
    MUTED  = '#9090B0'
    BORDER = '#2A3A5C'
    BTN_HV = '#1A4A80'

    df_ref = {}

    root = tk.Tk()
    root.title("Average Trend Dashboard Generator")
    root.configure(bg=BG)
    root.resizable(False, False)

    WIN_W, WIN_H = 560, 640
    root.update_idletasks()
    sx = (root.winfo_screenwidth()  - WIN_W) // 2
    sy = (root.winfo_screenheight() - WIN_H) // 2
    root.geometry(f"{WIN_W}x{WIN_H}+{sx}+{sy}")

    def lbl(parent, text, size=9, color=TEXT, bold=False, anchor='w', **kw):
        fw = 'bold' if bold else 'normal'
        return tk.Label(parent, text=text, bg=parent['bg'], fg=color,
                        font=('Helvetica', size, fw), anchor=anchor, **kw)

    def card(parent, **kw):
        return tk.Frame(parent, bg=CARD, highlightbackground=BORDER,
                        highlightthickness=1, **kw)

    def sep(parent):
        tk.Frame(parent, bg=BORDER, height=1).pack(fill='x', pady=6)

    # header
    hdr = tk.Frame(root, bg=ACCENT, height=58)
    hdr.pack(fill='x')
    hdr.pack_propagate(False)
    lbl(hdr, "  📊  Average Trend Dashboard Generator",
        size=13, bold=True, color='white').pack(side='left', padx=12, pady=10)

    body = tk.Frame(root, bg=BG, padx=20, pady=14)
    body.pack(fill='both', expand=True)

    # ── STEP 1: file ──────────────────────────────────────────────────────────
    lbl(body, "STEP 1 — Select Master Excel File",
        size=10, bold=True, color=TEAL).pack(anchor='w')
    sep(body)

    fc = card(body); fc.pack(fill='x', pady=(0,10))
    fr = tk.Frame(fc, bg=CARD, padx=10, pady=10); fr.pack(fill='x')
    file_var = tk.StringVar(value="No file selected")
    tk.Label(fr, textvariable=file_var, bg=CARD, fg=MUTED,
             font=('Helvetica', 8), anchor='w').pack(side='left', fill='x', expand=True)

    def browse_file():
        path = filedialog.askopenfilename(
            title="Select Master Excel File",
            filetypes=[("Excel files", "*.xlsx *.xls"), ("All files", "*.*")])
        if not path:
            return
        file_var.set(path)
        status_var.set("⏳ Loading file…"); root.update()
        try:
            sheet = detect_sheet(path)
            df = pd.read_excel(path, sheet_name=sheet)
            df['Month'] = pd.to_datetime(df['Month'])
            df_ref['df'] = df; df_ref['path'] = path

            projects = sorted(df['Project Name'].unique().tolist())
            proj_cb['values'] = projects
            proj_cb.set(projects[0])

            all_months = sorted(df['Month'].unique())
            month_strs = [m.strftime('%b %Y') for m in all_months]
            df_ref['months_map'] = {m.strftime('%b %Y'): m for m in all_months}

            from_cb['values'] = month_strs
            to_cb['values']   = month_strs
            if len(month_strs) >= 3:
                from_cb.set(month_strs[-3]); to_cb.set(month_strs[-1])
            elif month_strs:
                from_cb.set(month_strs[0]);  to_cb.set(month_strs[-1])

            validate_range()
            status_var.set(f"✅ Loaded — {len(df):,} records · {len(projects)} projects · {len(all_months)} months")
            status_lbl.config(fg=GREEN)
        except Exception as e:
            status_var.set(f"❌ {e}"); status_lbl.config(fg=RED)

    tk.Button(fr, text="Browse…", bg=ACCENT, fg=TEXT,
              activebackground=BTN_HV, activeforeground='white',
              relief='flat', font=('Helvetica', 9, 'bold'),
              cursor='hand2', padx=10, pady=4,
              command=browse_file).pack(side='right', padx=(8,0))

    # ── STEP 2: project dropdown ──────────────────────────────────────────────
    lbl(body, "STEP 2 — Select Project",
        size=10, bold=True, color=TEAL).pack(anchor='w', pady=(4,0))
    sep(body)

    pc = card(body); pc.pack(fill='x', pady=(0,10))
    pi = tk.Frame(pc, bg=CARD, padx=10, pady=10); pi.pack(fill='x')
    lbl(pi, "Project:", size=9, color=MUTED).pack(side='left')

    style = ttk.Style()
    style.theme_use('clam')
    style.configure('D.TCombobox',
                    fieldbackground=ACCENT, background=ACCENT,
                    foreground=TEXT, selectbackground=ACCENT,
                    selectforeground=TEXT, bordercolor=BORDER,
                    arrowcolor=TEXT, relief='flat')
    style.map('D.TCombobox', fieldbackground=[('readonly', ACCENT)],
              background=[('readonly', ACCENT)])

    proj_cb = ttk.Combobox(pi, style='D.TCombobox', state='readonly',
                            width=30, font=('Helvetica', 10, 'bold'))
    proj_cb.pack(side='left', padx=(10,0))

    # ── STEP 3: month range ───────────────────────────────────────────────────
    lbl(body, "STEP 3 — Select Month Range",
        size=10, bold=True, color=TEAL).pack(anchor='w', pady=(4,0))
    sep(body)

    mc = card(body); mc.pack(fill='x', pady=(0,10))
    mi = tk.Frame(mc, bg=CARD, padx=10, pady=10); mi.pack(fill='x')

    lbl(mi, "From:", size=9, color=MUTED).pack(side='left')
    from_cb = ttk.Combobox(mi, style='D.TCombobox', state='readonly',
                            width=12, font=('Helvetica', 9))
    from_cb.pack(side='left', padx=(8,20))

    lbl(mi, "To:", size=9, color=MUTED).pack(side='left')
    to_cb = ttk.Combobox(mi, style='D.TCombobox', state='readonly',
                          width=12, font=('Helvetica', 9))
    to_cb.pack(side='left', padx=(8,0))

    hint_var = tk.StringVar(value="  ⚠ load a file first")
    hint_lbl = tk.Label(mi, textvariable=hint_var, bg=CARD,
                         fg='#F5A623', font=('Helvetica', 8))
    hint_lbl.pack(side='left', padx=(14,0))

    def validate_range(*_):
        mm = df_ref.get('months_map', {})
        f, t = from_cb.get(), to_cb.get()
        if not f or not t or f not in mm or t not in mm:
            hint_var.set("  ⚠ select months"); hint_lbl.config(fg='#F5A623')
            return False
        all_m = sorted(mm.keys(), key=lambda x: mm[x])
        count = all_m.index(t) - all_m.index(f) + 1
        if count <= 0:
            hint_var.set("  ⚠ 'To' must be after 'From'"); hint_lbl.config(fg=RED)
            return False
        if count == 3:
            hint_var.set("  ✔ 3 months selected"); hint_lbl.config(fg=GREEN)
            return True
        hint_var.set(f"  ⚠ {count} month(s) — need 3"); hint_lbl.config(fg='#F5A623')
        return False

    from_cb.bind('<<ComboboxSelected>>', validate_range)
    to_cb.bind('<<ComboboxSelected>>',   validate_range)

    # ── STEP 4: output folder ─────────────────────────────────────────────────
    lbl(body, "STEP 4 — Output Folder",
        size=10, bold=True, color=TEAL).pack(anchor='w', pady=(4,0))
    sep(body)

    oc = card(body); oc.pack(fill='x', pady=(0,12))
    oi = tk.Frame(oc, bg=CARD, padx=10, pady=10); oi.pack(fill='x')
    out_var = tk.StringVar(value=os.getcwd())
    tk.Label(oi, textvariable=out_var, bg=CARD, fg=MUTED,
             font=('Helvetica', 8), anchor='w').pack(side='left', fill='x', expand=True)

    def browse_out():
        d = filedialog.askdirectory(title="Select Output Folder")
        if d: out_var.set(d)

    tk.Button(oi, text="Change…", bg=ACCENT, fg=TEXT,
              activebackground=BTN_HV, activeforeground='white',
              relief='flat', font=('Helvetica', 9, 'bold'),
              cursor='hand2', padx=10, pady=4,
              command=browse_out).pack(side='right', padx=(8,0))

    # ── status ────────────────────────────────────────────────────────────────
    status_var = tk.StringVar(value="👆 Browse and select a master Excel file to begin")
    status_lbl = tk.Label(body, textvariable=status_var, bg=BG, fg=MUTED,
                           font=('Helvetica', 8), wraplength=500, anchor='w')
    status_lbl.pack(fill='x', pady=(0,10))

    # ── generate button ───────────────────────────────────────────────────────
    def generate():
        if 'df' not in df_ref:
            messagebox.showerror("No File", "Please select a master Excel file first.")
            return
        project = proj_cb.get()
        if not project:
            messagebox.showerror("No Project", "Please select a project.")
            return
        if not validate_range():
            messagebox.showerror("Invalid Range",
                                 "Please select exactly 3 months (From → To).")
            return

        mm    = df_ref['months_map']
        all_m = sorted(mm.keys(), key=lambda x: mm[x])
        fi    = all_m.index(from_cb.get())
        ti    = all_m.index(to_cb.get())
        sel   = all_m[fi:ti+1]
        months_ts = [mm[s] for s in sel]

        df_all  = df_ref['df']
        mask    = (df_all['Project Name'] == project) & (df_all['Month'].isin(months_ts))
        df_proj = df_all[mask].copy()

        if df_proj.empty:
            messagebox.showerror("No Data",
                f"No records found for '{project}' in {sel[0]} – {sel[-1]}.")
            return

        out_dir  = out_var.get()
        filename = f"dashboard_{project}_{months_ts[-1].strftime('%Y%m')}.pdf"
        out_path = os.path.join(out_dir, filename)

        gen_btn.config(state='disabled', text="⏳  Generating…")
        status_var.set(f"⏳ Building dashboard for {project} ({sel[0]} – {sel[-1]})…")
        status_lbl.config(fg=TEAL)
        root.update()

        try:
            build_pdf(df_proj, project, months_ts, out_path)
            status_var.set(f"✅ Saved → {out_path}")
            status_lbl.config(fg=GREEN)
            if messagebox.askyesno("Done!", f"Dashboard saved:\n{out_path}\n\nOpen now?"):
                import subprocess, platform
                if platform.system() == 'Windows':
                    os.startfile(out_path)
                elif platform.system() == 'Darwin':
                    subprocess.Popen(['open', out_path])
                else:
                    subprocess.Popen(['xdg-open', out_path])
        except Exception as e:
            status_var.set(f"❌ {e}"); status_lbl.config(fg=RED)
            messagebox.showerror("Error", str(e))
        finally:
            gen_btn.config(state='normal', text="🚀  Generate Dashboard PDF")

    gen_btn = tk.Button(body, text="🚀  Generate Dashboard PDF",
                        bg=RED, fg='white', activebackground='#C0304A',
                        activeforeground='white', relief='flat',
                        font=('Helvetica', 12, 'bold'),
                        cursor='hand2', padx=16, pady=12,
                        command=generate)
    gen_btn.pack(fill='x')

    tk.Frame(root, bg=RED, height=4).pack(fill='x', side='bottom')
    root.mainloop()


if __name__ == '__main__':
    launch_gui()
