// src/services/api.ts
// All calls to the Flask backend go through here
// Matches Figma's app.py endpoints exactly

const BASE = "http://localhost:5000/api";

export interface ProjectsResponse {
  projects: string[];
  file: string;
}

export interface Month {
  value: string; // "2025-11"
  label: string; // "Nov 2025"
}

export interface MonthsResponse {
  months: Month[];
}

export interface CategoryData {
  category: string;
  spv: number[];
  ho: number[];
}

export interface DashboardData {
  project: string;
  months: string[];
  categories: string[];
  totalRecords: number;
  overall: {
    spv: number[];
    ho: number[];
  };
  categoryData: CategoryData[];
}

export interface GenerateResponse {
  success: boolean;
  file: string;
  downloadUrl: string;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export const api = {
  // GET /api/projects?file=output_master.xlsx
  async getProjects(file = "output_master.xlsx"): Promise<ProjectsResponse> {
    const res = await fetch(`${BASE}/projects?file=${encodeURIComponent(file)}`);
    return handleResponse(res);
  },

  // GET /api/months?file=output_master.xlsx
  async getMonths(file = "output_master.xlsx"): Promise<MonthsResponse> {
    const res = await fetch(`${BASE}/months?file=${encodeURIComponent(file)}`);
    return handleResponse(res);
  },

  // POST /api/dashboard/data
  async getDashboardData(
    project: string,
    fromMonth: string,
    toMonth: string,
    file = "output_master.xlsx"
  ): Promise<DashboardData> {
    const res = await fetch(`${BASE}/dashboard/data`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project, fromMonth, toMonth, file }),
    });
    return handleResponse(res);
  },

  // POST /api/dashboard/generate
  async generate(
    project: string,
    fromMonth: string,
    toMonth: string,
    file = "output_master.xlsx"
  ): Promise<GenerateResponse> {
    const res = await fetch(`${BASE}/dashboard/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project, fromMonth, toMonth, file }),
    });
    return handleResponse(res);
  },

  // GET /api/download/<filename>
  downloadUrl(filename: string): string {
    return `http://localhost:5000/api/download/${filename}`;
  },
};