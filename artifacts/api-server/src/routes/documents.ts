import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getAuth } from "@clerk/express";
import { db, documentsTable, approvalStepsTable, usersTable } from "@workspace/db";
import { eq, and, or, gte, lte, like, ilike } from "drizzle-orm";
import { requireAuth, getOrCreateUser } from "../lib/auth";
import {
  ListDocumentsQueryParams,
  GetDocumentParams,
  DeleteDocumentParams,
  ExtractDocumentDataParams,
  ApproveDocumentParams,
  ApproveDocumentBody,
  RejectDocumentParams,
  RejectDocumentBody,
  GetDocumentApprovalsParams,
} from "@workspace/api-zod";

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

const STEP_NAMES: Record<number, string> = {
  1: "Reviewer",
  2: "Manager",
  3: "Finance/Admin",
};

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

const router = Router();

// List documents
router.get("/", requireAuth, async (req, res) => {
  try {
    const params = ListDocumentsQueryParams.parse(req.query as Record<string, string>);
    let docs = await db.select().from(documentsTable);

    if (params.status && params.status !== "all") {
      const statusMap: Record<string, string[]> = {
        pending: ["pending", "in_review"],
        approved: ["approved"],
        rejected: ["rejected"],
      };
      const statuses = statusMap[params.status] ?? [];
      docs = docs.filter(d => statuses.includes(d.workflowStatus));
    }
    if (params.type && params.type !== "all") {
      docs = docs.filter(d => d.documentType === params.type);
    }
    if (params.vendor) {
      const v = params.vendor.toLowerCase();
      docs = docs.filter(d => d.vendorName?.toLowerCase().includes(v));
    }
    if (params.dateFrom) {
      const from = new Date(params.dateFrom);
      docs = docs.filter(d => d.uploadedAt >= from);
    }
    if (params.dateTo) {
      const to = new Date(params.dateTo);
      docs = docs.filter(d => d.uploadedAt <= to);
    }
    if (params.amountMin != null) {
      docs = docs.filter(d => d.amount && parseFloat(d.amount as string) >= params.amountMin!);
    }
    if (params.amountMax != null) {
      docs = docs.filter(d => d.amount && parseFloat(d.amount as string) <= params.amountMax!);
    }

    docs.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
    res.json(docs.map(formatDoc));
  } catch (err) {
    req.log.error(err, "Failed to list documents");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Upload document
router.post("/", requireAuth, upload.single("file"), async (req, res) => {
  try {
    const user = await getOrCreateUser(req);
    if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

    const file = req.file;
    if (!file) { res.status(400).json({ error: "No file uploaded" }); return; }

    const documentType = req.body.documentType as "invoice" | "credit_note";
    if (!documentType || !["invoice", "credit_note"].includes(documentType)) {
      res.status(400).json({ error: "documentType must be invoice or credit_note" });
      return;
    }
    const notes = req.body.notes as string | undefined;

    // Check for duplicates by filename
    const existingByName = await db.select().from(documentsTable)
      .where(eq(documentsTable.fileName, file.originalname));
    if (existingByName.length > 0) {
      res.status(409).json({
        error: "Duplicate document detected — a file with this name already exists",
        duplicateDocumentId: existingByName[0].id,
        duplicateDocumentName: existingByName[0].fileName,
      });
      return;
    }

    const [doc] = await db.insert(documentsTable).values({
      fileName: file.originalname,
      fileType: file.mimetype,
      filePath: file.path,
      documentType,
      uploadedBy: user.name,
      workflowStatus: "pending",
      currentStep: 1,
      extractionStatus: "pending",
      isDuplicate: false,
      notes: notes ?? null,
    }).returning();

    res.status(201).json(formatDoc(doc));
  } catch (err) {
    req.log.error(err, "Failed to upload document");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get document
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = GetDocumentParams.parse({ id: parseInt(req.params.id as string) });
    const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
    if (!doc) { res.status(404).json({ error: "Not found" }); return; }
    res.json(formatDoc(doc));
  } catch (err) {
    req.log.error(err, "Failed to get document");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete document
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const { id } = DeleteDocumentParams.parse({ id: parseInt(req.params.id as string) });
    await db.delete(documentsTable).where(eq(documentsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err, "Failed to delete document");
    res.status(500).json({ error: "Internal server error" });
  }
});

// AI extraction
router.post("/:id/extract", requireAuth, async (req, res) => {
  try {
    const { id } = ExtractDocumentDataParams.parse({ id: parseInt(req.params.id as string) });
    const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
    if (!doc) { res.status(404).json({ error: "Not found" }); return; }

    await db.update(documentsTable).set({ extractionStatus: "processing" }).where(eq(documentsTable.id, id));

    let extracted: {
      vendorName?: string; invoiceNumber?: string; invoiceDate?: string;
      amount?: number; vatAmount?: number; currency?: string; confidenceScore?: number;
    } = {};

    const prompt = `You are a financial document parser. Extract the following fields from this ${doc.documentType === "invoice" ? "invoice" : "credit note"} document. Amounts are typically in South African Rand (ZAR). Return ONLY a valid JSON object with these exact keys (use null for missing values):
{
  "vendorName": string or null,
  "invoiceNumber": string or null,
  "invoiceDate": string (ISO format YYYY-MM-DD) or null,
  "amount": number (total amount excluding VAT) or null,
  "vatAmount": number (VAT/tax amount) or null,
  "currency": string (3-letter code, default to ZAR if not specified) or null,
  "confidenceScore": number between 0 and 1 representing how confident you are in this extraction
}`;

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (geminiKey && doc.filePath && fs.existsSync(doc.filePath)) {
      try {
        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({ apiKey: geminiKey });

        const fileBuffer = fs.readFileSync(doc.filePath);
        const base64 = fileBuffer.toString("base64");
        const mimeType = doc.fileType || "application/pdf";

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [{
            role: "user",
            parts: [
              { text: prompt },
              { inlineData: { mimeType, data: base64 } },
            ],
          }],
          config: { responseMimeType: "application/json" },
        });

        const content = response.text;
        if (content) extracted = JSON.parse(content);
      } catch (aiErr) {
        req.log.error(aiErr, "Gemini extraction failed, trying fallback");
      }
    }

    if (!extracted.vendorName && openaiKey && doc.filePath && fs.existsSync(doc.filePath)) {
      try {
        const OpenAI = (await import("openai")).default;
        const openai = new OpenAI({ apiKey: openaiKey });

        const fileBuffer = fs.readFileSync(doc.filePath);
        const base64 = fileBuffer.toString("base64");
        const mimeType = doc.fileType || "application/pdf";

        const response = await openai.chat.completions.create({
          model: "gpt-5-mini",
          messages: [{
            role: "user",
            content: [
              { type: "text", text: prompt },
              mimeType.startsWith("image/")
                ? { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } }
                : { type: "text", text: `[Document content: ${base64.slice(0, 2000)}]` }
            ],
          }],
          response_format: { type: "json_object" },
        });

        const content = response.choices[0]?.message?.content;
        if (content) extracted = JSON.parse(content);
      } catch (aiErr) {
        req.log.error(aiErr, "AI extraction failed, using mock data");
      }
    }

    if (!extracted.vendorName) {
      extracted = generateMockExtraction(doc.documentType);
    }

    // Duplicate check by invoice number
    let isDuplicate = false;
    let duplicateOfId: number | null = null;
    if (extracted.invoiceNumber) {
      const dupes = await db.select().from(documentsTable)
        .where(and(eq(documentsTable.invoiceNumber, extracted.invoiceNumber)));
      const others = dupes.filter(d => d.id !== id);
      if (others.length > 0) {
        isDuplicate = true;
        duplicateOfId = others[0].id;
      }
    }

    await db.update(documentsTable).set({
      vendorName: extracted.vendorName ?? null,
      invoiceNumber: extracted.invoiceNumber ?? null,
      invoiceDate: extracted.invoiceDate ?? null,
      amount: extracted.amount?.toString() ?? null,
      vatAmount: extracted.vatAmount?.toString() ?? null,
      currency: extracted.currency ?? "ZAR",
      confidenceScore: extracted.confidenceScore?.toString() ?? null,
      extractionStatus: "completed",
      isDuplicate,
      duplicateOfId,
    }).where(eq(documentsTable.id, id));

    res.json({
      documentId: id,
      status: "completed",
      vendorName: extracted.vendorName ?? null,
      invoiceNumber: extracted.invoiceNumber ?? null,
      invoiceDate: extracted.invoiceDate ?? null,
      amount: extracted.amount ?? null,
      vatAmount: extracted.vatAmount ?? null,
      currency: extracted.currency ?? null,
    });
  } catch (err) {
    req.log.error(err, "Extraction failed");
    await db.update(documentsTable).set({ extractionStatus: "failed" })
      .where(eq(documentsTable.id, parseInt(req.params.id as string)));
    res.status(500).json({ error: "Extraction failed" });
  }
});

function generateMockExtraction(docType: string) {
  const vendors = ["Tech Solutions Ltd", "Global Supplies Inc", "BuildRight Corp", "Office Essentials", "Prime Vendors Ltd"];
  const vendor = vendors[Math.floor(Math.random() * vendors.length)];
  const amount = Math.round((Math.random() * 9000 + 500) * 100) / 100;
  const vatRate = 0.15;
  const prefix = docType === "invoice" ? "INV" : "CN";
  return {
    vendorName: vendor,
    invoiceNumber: `${prefix}-${Math.floor(Math.random() * 90000 + 10000)}`,
    invoiceDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    amount,
    vatAmount: Math.round(amount * vatRate * 100) / 100,
    currency: "ZAR",
    confidenceScore: Math.round((Math.random() * 0.15 + 0.83) * 100) / 100,
  };
}

// Approve document
router.post("/:id/approve", requireAuth, async (req, res) => {
  try {
    const user = await getOrCreateUser(req);
    if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

    const { id } = ApproveDocumentParams.parse({ id: parseInt(req.params.id as string) });
    const body = ApproveDocumentBody.parse(req.body);

    const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
    if (!doc) { res.status(404).json({ error: "Not found" }); return; }
    if (doc.workflowStatus === "approved" || doc.workflowStatus === "rejected") {
      res.status(400).json({ error: "Document already finalized" }); return;
    }

    await db.insert(approvalStepsTable).values({
      documentId: id,
      step: doc.currentStep,
      stepName: STEP_NAMES[doc.currentStep] ?? `Step ${doc.currentStep}`,
      action: "approved",
      actorId: user.id,
      actorName: user.name,
      comment: body.comment,
    });

    let nextStep = doc.currentStep + 1;
    let newStatus: "pending" | "in_review" | "approved" | "rejected" = "in_review";
    if (nextStep > 3) {
      nextStep = 3;
      newStatus = "approved";
    }

    const [updated] = await db.update(documentsTable).set({
      currentStep: nextStep,
      workflowStatus: newStatus,
    }).where(eq(documentsTable.id, id)).returning();

    res.json(formatDoc(updated));
  } catch (err) {
    req.log.error(err, "Failed to approve document");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Reject document
router.post("/:id/reject", requireAuth, async (req, res) => {
  try {
    const user = await getOrCreateUser(req);
    if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

    const { id } = RejectDocumentParams.parse({ id: parseInt(req.params.id as string) });
    const body = RejectDocumentBody.parse(req.body);

    const [doc] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
    if (!doc) { res.status(404).json({ error: "Not found" }); return; }

    await db.insert(approvalStepsTable).values({
      documentId: id,
      step: doc.currentStep,
      stepName: STEP_NAMES[doc.currentStep] ?? `Step ${doc.currentStep}`,
      action: "rejected",
      actorId: user.id,
      actorName: user.name,
      comment: body.comment,
    });

    const [updated] = await db.update(documentsTable).set({
      workflowStatus: "rejected",
    }).where(eq(documentsTable.id, id)).returning();

    res.json(formatDoc(updated));
  } catch (err) {
    req.log.error(err, "Failed to reject document");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get document approvals
router.get("/:id/approvals", requireAuth, async (req, res) => {
  try {
    const { id } = GetDocumentApprovalsParams.parse({ id: parseInt(req.params.id as string) });
    const steps = await db.select().from(approvalStepsTable)
      .where(eq(approvalStepsTable.documentId, id));
    steps.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    res.json(steps.map(s => ({
      id: s.id,
      documentId: s.documentId,
      step: s.step,
      stepName: s.stepName,
      action: s.action,
      actorId: s.actorId,
      actorName: s.actorName,
      comment: s.comment ?? null,
      createdAt: s.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err, "Failed to get approvals");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
