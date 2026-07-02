const BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    credentials: "include",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, formData: FormData) =>
    fetch(`${BASE}${path}`, { method: "POST", body: formData, credentials: "include" }).then(async (r) => {
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body.error ?? `HTTP ${r.status}`);
      }
      return r.json() as Promise<T>;
    }),
};

export interface Document {
  id: number;
  fileName: string;
  fileType: string;
  documentType: "invoice" | "credit_note";
  uploadedBy: string;
  uploadedAt: string;
  workflowStatus: "pending" | "in_review" | "approved" | "rejected";
  currentStep: number;
  vendorName: string | null;
  invoiceNumber: string | null;
  invoiceDate: string | null;
  amount: number | null;
  vatAmount: number | null;
  currency: string | null;
  extractionStatus: "pending" | "processing" | "completed" | "failed";
  isDuplicate: boolean;
  duplicateOfId: number | null;
  notes: string | null;
  filePath: string | null;
}

export interface ApprovalStep {
  id: number;
  documentId: number;
  step: number;
  stepName: string;
  action: "approved" | "rejected" | "pending";
  actorId: string;
  actorName: string;
  comment: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  totalDocuments: number;
  pendingApproval: number;
  approved: number;
  rejected: number;
  totalAmount: number;
  pendingAmount: number;
  documentsThisMonth: number;
  duplicatesDetected: number;
  recentDocuments: Document[];
  approvalBreakdown: { step: number; stepName: string; count: number }[];
}

export interface SpendReport {
  totalAmount: number;
  totalVat: number;
  documentCount: number;
  byVendor: { vendor: string; totalAmount: number; vatAmount: number; documentCount: number }[];
  byMonth: { month: string; totalAmount: number; documentCount: number }[];
  byStatus: { status: string; count: number; totalAmount: number }[];
  byType: { type: string; count: number; totalAmount: number }[];
}

export interface InsightItem {
  title: string;
  description: string;
  severity: "info" | "warning" | "critical";
  value: string | null;
}

export interface AIInsights {
  summary: string;
  trends: InsightItem[];
  anomalies: InsightItem[];
  recommendations: InsightItem[];
  generatedAt: string;
}
