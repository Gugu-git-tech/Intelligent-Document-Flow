import { Router } from "express";
import { db, documentsTable, approvalStepsTable } from "@workspace/db";
import { eq, count, sum, and, gte, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/summary", requireAuth, async (req, res) => {
  try {
    const allDocs = await db.select().from(documentsTable);

    const totalDocuments = allDocs.length;
    const pendingApproval = allDocs.filter(d => d.workflowStatus === "pending" || d.workflowStatus === "in_review").length;
    const approved = allDocs.filter(d => d.workflowStatus === "approved").length;
    const rejected = allDocs.filter(d => d.workflowStatus === "rejected").length;
    const duplicatesDetected = allDocs.filter(d => d.isDuplicate).length;

    const totalAmount = allDocs
      .filter(d => d.amount)
      .reduce((acc, d) => acc + parseFloat(d.amount as string), 0);

    const pendingAmount = allDocs
      .filter(d => (d.workflowStatus === "pending" || d.workflowStatus === "in_review") && d.amount)
      .reduce((acc, d) => acc + parseFloat(d.amount as string), 0);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const documentsThisMonth = allDocs.filter(d => d.uploadedAt >= startOfMonth).length;

    const recentDocuments = allDocs
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())
      .slice(0, 10)
      .map(formatDoc);

    const approvalBreakdown = [
      { step: 1, stepName: "Reviewer", count: allDocs.filter(d => d.currentStep === 1 && (d.workflowStatus === "pending" || d.workflowStatus === "in_review")).length },
      { step: 2, stepName: "Manager", count: allDocs.filter(d => d.currentStep === 2).length },
      { step: 3, stepName: "Finance/Admin", count: allDocs.filter(d => d.currentStep === 3).length },
    ];

    res.json({
      totalDocuments,
      pendingApproval,
      approved,
      rejected,
      totalAmount,
      pendingAmount,
      documentsThisMonth,
      duplicatesDetected,
      recentDocuments,
      approvalBreakdown,
    });
  } catch (err) {
    req.log.error(err, "Dashboard summary failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

function formatDoc(d: typeof documentsTable.$inferSelect) {
  return {
    id: d.id,
    fileName: d.fileName,
    fileType: d.fileType,
    documentType: d.documentType,
    uploadedBy: d.uploadedBy,
    uploadedAt: d.uploadedAt.toISOString(),
    workflowStatus: d.workflowStatus,
    currentStep: d.currentStep,
    vendorName: d.vendorName ?? null,
    invoiceNumber: d.invoiceNumber ?? null,
    invoiceDate: d.invoiceDate ?? null,
    amount: d.amount ? parseFloat(d.amount as string) : null,
    vatAmount: d.vatAmount ? parseFloat(d.vatAmount as string) : null,
    currency: d.currency ?? null,
    extractionStatus: d.extractionStatus,
    isDuplicate: d.isDuplicate,
    duplicateOfId: d.duplicateOfId ?? null,
    notes: d.notes ?? null,
    filePath: d.filePath ?? null,
  };
}

export default router;
