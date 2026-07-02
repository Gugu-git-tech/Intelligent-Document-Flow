import { Router } from "express";
import { db, documentsTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { GetSpendReportQueryParams, GetVendorReportQueryParams, GetVatReportQueryParams, ExportReportQueryParams } from "@workspace/api-zod";

const router = Router();

function applyFilters(docs: (typeof documentsTable.$inferSelect)[], params: {
  dateFrom?: string | null;
  dateTo?: string | null;
  vendor?: string | null;
  status?: string | null;
  type?: string | null;
}) {
  let filtered = [...docs];
  if (params.dateFrom) {
    const from = new Date(params.dateFrom);
    filtered = filtered.filter(d => d.uploadedAt >= from);
  }
  if (params.dateTo) {
    const to = new Date(params.dateTo);
    filtered = filtered.filter(d => d.uploadedAt <= to);
  }
  if (params.vendor) {
    const v = params.vendor.toLowerCase();
    filtered = filtered.filter(d => d.vendorName?.toLowerCase().includes(v));
  }
  if (params.status && params.status !== "all") {
    filtered = filtered.filter(d => d.workflowStatus === params.status);
  }
  if (params.type && params.type !== "all") {
    filtered = filtered.filter(d => d.documentType === params.type);
  }
  return filtered;
}

router.get("/spend", requireAuth, async (req, res) => {
  try {
    const params = GetSpendReportQueryParams.parse(req.query);
    const allDocs = await db.select().from(documentsTable);
    const docs = applyFilters(allDocs, params);

    const totalAmount = docs.reduce((acc, d) => acc + (d.amount ? parseFloat(d.amount as string) : 0), 0);
    const totalVat = docs.reduce((acc, d) => acc + (d.vatAmount ? parseFloat(d.vatAmount as string) : 0), 0);

    const vendorMap = new Map<string, { totalAmount: number; vatAmount: number; count: number }>();
    docs.forEach(d => {
      const vendor = d.vendorName ?? "Unknown";
      const existing = vendorMap.get(vendor) ?? { totalAmount: 0, vatAmount: 0, count: 0 };
      vendorMap.set(vendor, {
        totalAmount: existing.totalAmount + (d.amount ? parseFloat(d.amount as string) : 0),
        vatAmount: existing.vatAmount + (d.vatAmount ? parseFloat(d.vatAmount as string) : 0),
        count: existing.count + 1,
      });
    });

    const monthMap = new Map<string, { totalAmount: number; count: number }>();
    docs.forEach(d => {
      const month = d.uploadedAt.toISOString().slice(0, 7);
      const existing = monthMap.get(month) ?? { totalAmount: 0, count: 0 };
      monthMap.set(month, {
        totalAmount: existing.totalAmount + (d.amount ? parseFloat(d.amount as string) : 0),
        count: existing.count + 1,
      });
    });

    const statusMap = new Map<string, { count: number; totalAmount: number }>();
    docs.forEach(d => {
      const existing = statusMap.get(d.workflowStatus) ?? { count: 0, totalAmount: 0 };
      statusMap.set(d.workflowStatus, {
        count: existing.count + 1,
        totalAmount: existing.totalAmount + (d.amount ? parseFloat(d.amount as string) : 0),
      });
    });

    const typeMap = new Map<string, { count: number; totalAmount: number }>();
    docs.forEach(d => {
      const existing = typeMap.get(d.documentType) ?? { count: 0, totalAmount: 0 };
      typeMap.set(d.documentType, {
        count: existing.count + 1,
        totalAmount: existing.totalAmount + (d.amount ? parseFloat(d.amount as string) : 0),
      });
    });

    res.json({
      totalAmount: Math.round(totalAmount * 100) / 100,
      totalVat: Math.round(totalVat * 100) / 100,
      documentCount: docs.length,
      byVendor: Array.from(vendorMap.entries()).map(([vendor, v]) => ({
        vendor,
        totalAmount: Math.round(v.totalAmount * 100) / 100,
        vatAmount: Math.round(v.vatAmount * 100) / 100,
        documentCount: v.count,
      })).sort((a, b) => b.totalAmount - a.totalAmount),
      byMonth: Array.from(monthMap.entries()).map(([month, v]) => ({
        month,
        totalAmount: Math.round(v.totalAmount * 100) / 100,
        documentCount: v.count,
      })).sort((a, b) => a.month.localeCompare(b.month)),
      byStatus: Array.from(statusMap.entries()).map(([status, v]) => ({
        status,
        count: v.count,
        totalAmount: Math.round(v.totalAmount * 100) / 100,
      })),
      byType: Array.from(typeMap.entries()).map(([type, v]) => ({
        type,
        count: v.count,
        totalAmount: Math.round(v.totalAmount * 100) / 100,
      })),
    });
  } catch (err) {
    req.log.error(err, "Spend report failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/vendors", requireAuth, async (req, res) => {
  try {
    const params = GetVendorReportQueryParams.parse(req.query);
    const allDocs = await db.select().from(documentsTable);
    const docs = applyFilters(allDocs, params);

    const vendorMap = new Map<string, { totalAmount: number; vatAmount: number; count: number }>();
    docs.forEach(d => {
      const vendor = d.vendorName ?? "Unknown";
      const existing = vendorMap.get(vendor) ?? { totalAmount: 0, vatAmount: 0, count: 0 };
      vendorMap.set(vendor, {
        totalAmount: existing.totalAmount + (d.amount ? parseFloat(d.amount as string) : 0),
        vatAmount: existing.vatAmount + (d.vatAmount ? parseFloat(d.vatAmount as string) : 0),
        count: existing.count + 1,
      });
    });

    res.json(Array.from(vendorMap.entries()).map(([vendor, v]) => ({
      vendor,
      totalAmount: Math.round(v.totalAmount * 100) / 100,
      vatAmount: Math.round(v.vatAmount * 100) / 100,
      documentCount: v.count,
    })).sort((a, b) => b.totalAmount - a.totalAmount));
  } catch (err) {
    req.log.error(err, "Vendor report failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/vat", requireAuth, async (req, res) => {
  try {
    const params = GetVatReportQueryParams.parse(req.query);
    const allDocs = await db.select().from(documentsTable);
    const docs = applyFilters(allDocs, params);

    const totalAmount = docs.reduce((acc, d) => acc + (d.amount ? parseFloat(d.amount as string) : 0), 0);
    const totalVat = docs.reduce((acc, d) => acc + (d.vatAmount ? parseFloat(d.vatAmount as string) : 0), 0);
    const vatRate = totalAmount > 0 ? Math.round((totalVat / totalAmount) * 10000) / 100 : 0;

    const vendorMap = new Map<string, { totalAmount: number; vatAmount: number; count: number }>();
    docs.forEach(d => {
      const vendor = d.vendorName ?? "Unknown";
      const existing = vendorMap.get(vendor) ?? { totalAmount: 0, vatAmount: 0, count: 0 };
      vendorMap.set(vendor, {
        totalAmount: existing.totalAmount + (d.amount ? parseFloat(d.amount as string) : 0),
        vatAmount: existing.vatAmount + (d.vatAmount ? parseFloat(d.vatAmount as string) : 0),
        count: existing.count + 1,
      });
    });

    res.json({
      totalVat: Math.round(totalVat * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
      vatRate,
      byVendor: Array.from(vendorMap.entries()).map(([vendor, v]) => ({
        vendor,
        totalAmount: Math.round(v.totalAmount * 100) / 100,
        vatAmount: Math.round(v.vatAmount * 100) / 100,
        documentCount: v.count,
      })).sort((a, b) => b.vatAmount - a.vatAmount),
    });
  } catch (err) {
    req.log.error(err, "VAT report failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/export", requireAuth, async (req, res) => {
  try {
    const params = ExportReportQueryParams.parse(req.query);
    const allDocs = await db.select().from(documentsTable);
    const docs = applyFilters(allDocs, params);

    const headers = ["ID", "File Name", "Type", "Vendor", "Invoice #", "Date", "Amount", "VAT", "Currency", "Status", "Uploaded By", "Uploaded At"];
    const rows = docs.map(d => ({
      ID: d.id,
      "File Name": d.fileName,
      Type: d.documentType,
      Vendor: d.vendorName ?? "",
      "Invoice #": d.invoiceNumber ?? "",
      Date: d.invoiceDate ?? "",
      Amount: d.amount ? parseFloat(d.amount as string) : "",
      VAT: d.vatAmount ? parseFloat(d.vatAmount as string) : "",
      Currency: d.currency ?? "",
      Status: d.workflowStatus,
      "Uploaded By": d.uploadedBy,
      "Uploaded At": d.uploadedAt.toISOString(),
    }));

    res.json({ headers, rows });
  } catch (err) {
    req.log.error(err, "Export failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
