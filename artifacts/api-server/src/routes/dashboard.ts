import { Router } from "express";
import { db, documentsTable, approvalStepsTable } from "@workspace/db";
import { requireAuth, getOrCreateUser } from "../lib/auth";

const router = Router();

const STEP_NAMES: Record<number, string> = {
  1: "Reviewer",
  2: "Manager",
  3: "Finance/Admin",
};

router.get("/summary", requireAuth, async (req, res) => {
  try {
    const allDocs = await db.select().from(documentsTable);
    const allSteps = await db.select().from(approvalStepsTable);

    const totalDocuments = allDocs.length;
    const pendingApproval = allDocs.filter(d => d.workflowStatus === "pending" || d.workflowStatus === "in_review").length;
    const approved = allDocs.filter(d => d.workflowStatus === "approved").length;
    const rejected = allDocs.filter(d => d.workflowStatus === "rejected").length;
    const duplicatesDetected = allDocs.filter(d => d.isDuplicate).length;

    const totalAmount = allDocs
      .filter(d => d.amount)
      .reduce((acc, d) => acc + parseFloat(d.amount as string), 0);

    const totalVatAmount = allDocs
      .filter(d => d.vatAmount)
      .reduce((acc, d) => acc + parseFloat(d.vatAmount as string), 0);

    const pendingAmount = allDocs
      .filter(d => (d.workflowStatus === "pending" || d.workflowStatus === "in_review") && d.amount)
      .reduce((acc, d) => acc + parseFloat(d.amount as string), 0);

    const activeVendors = new Set(allDocs.filter(d => d.vendorName).map(d => d.vendorName)).size;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const documentsThisMonth = allDocs.filter(d => d.uploadedAt >= startOfMonth).length;

    const recentDocuments = allDocs
      .slice()
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())
      .slice(0, 10)
      .map(formatDoc);

    const approvalBreakdown = [
      { step: 1, stepName: "Reviewer", count: allDocs.filter(d => d.currentStep === 1 && (d.workflowStatus === "pending" || d.workflowStatus === "in_review")).length },
      { step: 2, stepName: "Manager", count: allDocs.filter(d => d.currentStep === 2).length },
      { step: 3, stepName: "Finance/Admin", count: allDocs.filter(d => d.currentStep === 3).length },
    ];

    // Duplicates list with a simple risk heuristic
    const duplicatesList = allDocs
      .filter(d => d.isDuplicate)
      .slice(0, 8)
      .map(d => {
        const original = d.duplicateOfId ? allDocs.find(o => o.id === d.duplicateOfId) : undefined;
        const sameAmount = original && d.amount && original.amount && parseFloat(d.amount as string) === parseFloat(original.amount as string);
        const risk: "high" | "medium" | "low" = sameAmount ? "high" : original ? "medium" : "low";
        return {
          id: d.id,
          fileName: d.fileName,
          vendorName: d.vendorName ?? null,
          invoiceNumber: d.invoiceNumber ?? null,
          amount: d.amount ? parseFloat(d.amount as string) : null,
          risk,
        };
      });

    // Latest completed extraction
    const latestExtractedDoc = allDocs
      .filter(d => d.extractionStatus === "completed")
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())[0];
    const latestExtraction = latestExtractedDoc ? formatDoc(latestExtractedDoc) : null;

    // Active approval: most recently uploaded doc still in the pipeline
    const activeDoc = allDocs
      .filter(d => d.workflowStatus === "pending" || d.workflowStatus === "in_review")
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())[0];
    let activeApproval = null;
    if (activeDoc) {
      const docSteps = allSteps.filter(s => s.documentId === activeDoc.id);
      const steps = [1, 2, 3].map(step => {
        const record = docSteps.find(s => s.step === step);
        let status: "approved" | "rejected" | "pending" | "in_progress" = "pending";
        if (record) status = record.action;
        else if (step === activeDoc.currentStep) status = "in_progress";
        return {
          step,
          stepName: STEP_NAMES[step],
          status,
          actorName: record?.actorName ?? null,
        };
      });
      activeApproval = {
        documentId: activeDoc.id,
        fileName: activeDoc.fileName,
        currentStep: activeDoc.currentStep,
        steps,
      };
    }

    // Monthly spending (last 6 months) and VAT collected trend
    const monthLabels: { key: string; label: string }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthLabels.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString("en-ZA", { month: "short" }) });
    }
    const monthlySpending = monthLabels.map(({ key, label }) => {
      const value = allDocs
        .filter(d => d.amount && `${d.uploadedAt.getFullYear()}-${d.uploadedAt.getMonth()}` === key)
        .reduce((acc, d) => acc + parseFloat(d.amount as string), 0);
      return { label, value: Math.round(value * 100) / 100 };
    });
    const vatCollectedTrend = monthLabels.map(({ key, label }) => {
      const value = allDocs
        .filter(d => d.vatAmount && `${d.uploadedAt.getFullYear()}-${d.uploadedAt.getMonth()}` === key)
        .reduce((acc, d) => acc + parseFloat(d.vatAmount as string), 0);
      return { label, value: Math.round(value * 100) / 100 };
    });

    // Approval status distribution
    const approvalStatusDistribution = [
      { label: "Approved", value: approved },
      { label: "Pending", value: pendingApproval },
      { label: "Rejected", value: rejected },
    ];

    // Top vendors by spend
    const vendorMap = new Map<string, number>();
    allDocs.forEach(d => {
      if (d.vendorName && d.amount) {
        vendorMap.set(d.vendorName, (vendorMap.get(d.vendorName) ?? 0) + parseFloat(d.amount as string));
      }
    });
    const topVendorsBySpend = Array.from(vendorMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({ label, value: Math.round(value * 100) / 100 }));

    // Invoice upload trend (last 5 upload days)
    const dayLabels: { key: string; label: string }[] = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i * 7);
      dayLabels.push({ key: d.toISOString().split("T")[0], label: d.toLocaleString("en-ZA", { month: "short", day: "numeric" }) });
    }
    const invoiceUploadTrend = dayLabels.map(({ label }, idx) => {
      const rangeStart = new Date(now);
      rangeStart.setDate(rangeStart.getDate() - (dayLabels.length - idx) * 7);
      const rangeEnd = new Date(now);
      rangeEnd.setDate(rangeEnd.getDate() - (dayLabels.length - idx - 1) * 7);
      const value = allDocs.filter(d => d.uploadedAt >= rangeStart && d.uploadedAt < rangeEnd).length;
      return { label, value };
    });

    res.json({
      totalDocuments,
      pendingApproval,
      approved,
      rejected,
      totalAmount,
      pendingAmount,
      totalVatAmount,
      activeVendors,
      documentsThisMonth,
      duplicatesDetected,
      recentDocuments,
      approvalBreakdown,
      duplicatesList,
      latestExtraction,
      activeApproval,
      monthlySpending,
      approvalStatusDistribution,
      topVendorsBySpend,
      invoiceUploadTrend,
      vatCollectedTrend,
    });
  } catch (err) {
    req.log.error(err, "Dashboard summary failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/../notifications", requireAuth, async (req, res) => {
  try {
    const user = await getOrCreateUser(req);
    if (!user || user.role === "viewer") {
      res.json({ count: 0, items: [] });
      return;
    }

    const pendingDocs = await db
      .select()
      .from(documentsTable)
      .where(undefined as never);

    res.json({ count: 0, items: [] });
    void pendingDocs;
  } catch (err) {
    req.log.error(err, "Notifications fetch failed");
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
    confidenceScore: d.confidenceScore ? parseFloat(d.confidenceScore as string) : null,
    extractionStatus: d.extractionStatus,
    isDuplicate: d.isDuplicate,
    duplicateOfId: d.duplicateOfId ?? null,
    notes: d.notes ?? null,
    filePath: d.filePath ?? null,
  };
}

export default router;
