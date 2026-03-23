"""
Dashboard Average API
---------------------
Flask API for the Average Trend Dashboard application.
Provides endpoints for loading Excel data and generating dashboard PDFs.

Usage:
    python app.py

The API runs on http://localhost:5000

Folder structure expected:
    project/
    ├── generate_dashboard.py   ← PDF generator
    ├── app.py                  ← this file (can also be in api/ subfolder)
    └── *.xlsx                  ← your master Excel file(s)
"""

import os
import sys
import glob
import warnings
warnings.filterwarnings('ignore')

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import pandas as pd
from datetime import datetime

# ── path setup: works whether app.py is in root OR api/ subfolder ─────────────
THIS_DIR    = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = THIS_DIR if os.path.exists(os.path.join(THIS_DIR, 'generate_dashboard.py')) \
              else os.path.dirname(THIS_DIR)
sys.path.insert(0, PROJECT_DIR)

from generate_dashboard import build_pdf   # import once at top, not inside functions

# ── app setup ─────────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:3000"])

REQUIRED_COLS = {'Project Name', 'Category', 'SPV Final Rating', 'HO Final Rating', 'Month'}


# ── helpers ───────────────────────────────────────────────────────────────────
def detect_sheet(file_path: str) -> str:
    """Return the first sheet that has all required columns."""
    xl = pd.ExcelFile(file_path)
    for name in xl.sheet_names:
        try:
            sample = pd.read_excel(xl, sheet_name=name, nrows=2)
            if REQUIRED_COLS.issubset(set(sample.columns)):
                return name
        except Exception:
            continue
    raise ValueError(
        f"No valid sheet found in '{os.path.basename(file_path)}'.\n"
        f"Sheets found: {', '.join(xl.sheet_names)}\n"
        f"Required columns: {', '.join(sorted(REQUIRED_COLS))}"
    )


def resolve_excel(requested: str) -> str:
    """
    Find the Excel file to use:
    1. Exact path if it exists
    2. File by name inside PROJECT_DIR
    3. Any .xlsx file in PROJECT_DIR (fallback)
    """
    # exact path
    if os.path.isabs(requested) and os.path.exists(requested):
        return requested
    # relative to project dir
    candidate = os.path.join(PROJECT_DIR, requested)
    if os.path.exists(candidate):
        return candidate
    # fallback: first xlsx in project dir
    xlsx_files = glob.glob(os.path.join(PROJECT_DIR, '*.xlsx'))
    if xlsx_files:
        return xlsx_files[0]
    raise FileNotFoundError(
        f"No Excel file found. Put your master .xlsx file in:\n{PROJECT_DIR}"
    )


def err(msg, code=400):
    return jsonify({'error': msg}), code


def parse_month(s: str) -> datetime:
    """Parse YYYY-MM string into datetime."""
    return datetime.strptime(s, '%Y-%m')


# ── routes ────────────────────────────────────────────────────────────────────

@app.get('/health')
def health():
    return jsonify({
        'status': 'healthy',
        'message': 'Dashboard API is running',
        'timestamp': datetime.now().isoformat(),
        'project_dir': PROJECT_DIR,
    })


@app.get('/api/projects')
def get_projects():
    """GET /api/projects?file=output_master.xlsx"""
    try:
        full_path = resolve_excel(request.args.get('file', 'output_master.xlsx'))
        sheet = detect_sheet(full_path)
        df = pd.read_excel(full_path, sheet_name=sheet, usecols=['Project Name', 'Month'])
        df['Month'] = pd.to_datetime(df['Month'])
        projects = sorted(df['Project Name'].dropna().unique().tolist())
        return jsonify({'projects': projects, 'file': os.path.basename(full_path)})
    except Exception as e:
        return err(str(e), 500)


@app.get('/api/months')
def get_months():
    """GET /api/months?file=output_master.xlsx"""
    try:
        full_path = resolve_excel(request.args.get('file', 'output_master.xlsx'))
        sheet = detect_sheet(full_path)
        df = pd.read_excel(full_path, sheet_name=sheet, usecols=['Month'])
        df['Month'] = pd.to_datetime(df['Month'])
        all_months = sorted(df['Month'].unique())
        return jsonify({
            'months': [
                {'value': m.strftime('%Y-%m'), 'label': m.strftime('%b %Y')}
                for m in all_months
            ]
        })
    except Exception as e:
        return err(str(e), 500)


@app.post('/api/dashboard/data')
def get_dashboard_data():
    """
    POST /api/dashboard/data
    Body: { project, fromMonth, toMonth, file? }
    Returns aggregated chart data (no PDF generated).
    """
    try:
        body       = request.get_json(force=True) or {}
        project    = body.get('project')
        from_month = body.get('fromMonth')
        to_month   = body.get('toMonth')

        if not all([project, from_month, to_month]):
            return err('Missing required fields: project, fromMonth, toMonth')

        full_path = resolve_excel(body.get('file', 'output_master.xlsx'))
        sheet     = detect_sheet(full_path)
        df        = pd.read_excel(full_path, sheet_name=sheet)
        df['Month'] = pd.to_datetime(df['Month'])

        from_ts = parse_month(from_month)
        to_ts   = parse_month(to_month)

        all_months      = sorted(df['Month'].unique())
        months_in_range = [m for m in all_months if from_ts <= m <= to_ts]

        if len(months_in_range) < 3:
            return err(f'Selected range has {len(months_in_range)} month(s) — need at least 3')

        mask     = (df['Project Name'] == project) & (df['Month'].isin(months_in_range))
        filtered = df[mask].copy()

        if filtered.empty:
            return err(f"No data for project '{project}' in selected range", 404)

        categories = sorted(filtered['Category'].unique().tolist())
        overall    = filtered.groupby('Month')[['SPV Final Rating', 'HO Final Rating']].mean().reset_index().sort_values('Month')
        cat_month  = filtered.groupby(['Month', 'Category'])[['SPV Final Rating', 'HO Final Rating']].mean().reset_index()

        category_data = []
        for cat in categories:
            sub = cat_month[cat_month['Category'] == cat].sort_values('Month')
            category_data.append({
                'category': cat,
                'spv': [round(v, 3) for v in sub['SPV Final Rating'].tolist()],
                'ho':  [round(v, 3) for v in sub['HO Final Rating'].tolist()],
            })

        return jsonify({
            'project':      project,
            'months':       [m.strftime('%b %Y') for m in months_in_range],
            'categories':   categories,
            'totalRecords': len(filtered),
            'overall': {
                'spv': [round(v, 3) for v in overall['SPV Final Rating'].tolist()],
                'ho':  [round(v, 3) for v in overall['HO Final Rating'].tolist()],
            },
            'categoryData': category_data,
        })
    except Exception as e:
        return err(str(e), 500)


@app.post('/api/dashboard/generate')
def generate_dashboard():
    """
    POST /api/dashboard/generate
    Body: { project, fromMonth, toMonth, file? }
    Generates PDF and returns download URL.
    """
    try:
        body       = request.get_json(force=True) or {}
        project    = body.get('project')
        from_month = body.get('fromMonth')
        to_month   = body.get('toMonth')

        if not all([project, from_month, to_month]):
            return err('Missing required fields: project, fromMonth, toMonth')

        full_path = resolve_excel(body.get('file', 'output_master.xlsx'))
        sheet     = detect_sheet(full_path)
        df        = pd.read_excel(full_path, sheet_name=sheet)
        df['Month'] = pd.to_datetime(df['Month'])

        from_ts = parse_month(from_month)
        to_ts   = parse_month(to_month)

        all_months      = sorted(df['Month'].unique())
        months_in_range = [m for m in all_months if from_ts <= m <= to_ts]

        if len(months_in_range) < 3:
            return err(f'Selected range has {len(months_in_range)} month(s) — need at least 3')

        mask     = (df['Project Name'] == project) & (df['Month'].isin(months_in_range))
        filtered = df[mask].copy()

        if filtered.empty:
            return err(f"No data for project '{project}' in selected range", 404)

        output_filename = f"dashboard_{project}_{months_in_range[-1].strftime('%Y%m')}.pdf"
        output_path     = os.path.join(PROJECT_DIR, output_filename)

        build_pdf(filtered, project, months_in_range, output_path)

        return jsonify({
            'success':     True,
            'file':        output_filename,
            'downloadUrl': f'/api/download/{output_filename}',
        })
    except Exception as e:
        return err(str(e), 500)


@app.get('/api/download/<filename>')
def download_file(filename):
    """GET /api/download/dashboard_APEL_202601.pdf"""
    try:
        # security: strip any path traversal
        filename  = os.path.basename(filename)
        file_path = os.path.join(PROJECT_DIR, filename)
        if not os.path.exists(file_path):
            return err('File not found', 404)
        return send_file(file_path, as_attachment=True, mimetype='application/pdf')
    except Exception as e:
        return err(str(e), 500)


# ── entry point ───────────────────────────────────────────────────────────────
if __name__ == '__main__':
    print("=" * 50)
    print("  Dashboard Average API")
    print(f"  Project dir : {PROJECT_DIR}")
    print("  Running on  : http://localhost:5000")
    print("=" * 50)
    app.run(host='0.0.0.0', port=5000, debug=True)