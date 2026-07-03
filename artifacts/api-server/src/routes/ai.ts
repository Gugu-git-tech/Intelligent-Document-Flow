import { Router } from "express";
import { db, documentsTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/insights", requireAuth, async (req, res) => {
  try {
    const allDocs = await db.select().from(documentsTable);
    const approved = allDocs.filter(d => d.workflowStatus === "approved");
    const pending = allDocs.filter(d => d.workflowStatus === "pending" || d.workflowStatus === "in_review");
    const rejected = allDocs.filter(d => d.workflowStatus === "rejected");
    const duplicates = allDocs.filter(d => d.isDuplicate);

    const totalAmount = approved.reduce((acc, d) => acc + (d.amount ? parseFloat(d.amount as string) : 0), 0);
    const totalVat = approved.reduce((acc, d) => acc + (d.vatAmount ? parseFloat(d.vatAmount as string) : 0), 0);

    const vendorMap = new Map<string, number>();
    approved.forEach(d => {
      if (d.vendorName) {
        vendorMap.set(d.vendorName, (vendorMap.get(d.vendorName) ?? 0) + (d.amount ? parseFloat(d.amount as string) : 0));
      }
    });

    const topVendor = Array.from(vendorMap.entries()).sort((a, b) => b[1] - a[1])[0];

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    const prompt = `You are a financial analyst AI. Analyze this document management data (all monetary values are in South African Rand, ZAR) and provide insights.

Data:
- Total documents: ${allDocs.length}
- Approved: ${approved.length}, Pending: ${pending.length}, Rejected: ${rejected.length}
- Total approved spend: R${totalAmount.toFixed(2)}
- Total VAT: R${totalVat.toFixed(2)}
- Duplicate documents detected: ${duplicates.length}
- Top vendors by spend: ${Array.from(vendorMap.entries()).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([v,a])=>`${v}: R${a.toFixed(2)}`).join(", ")}

Return a JSON object with:
{
  "summary": "2-3 sentence executive summary",
  "trends": [{"title": string, "description": string, "severity": "info"|"warning"|"critical", "value": string|null}],
  "anomalies": [{"title": string, "description": string, "severity": "info"|"warning"|"critical", "value": string|null}],
  "recommendations": [{"title": string, "description": string, "severity": "info"|"warning"|"critical", "value": string|null}]
}
Each array should have 2-4 items. Be specific and actionable. Use "R" as the currency symbol in any value strings.`;

    if (geminiKey && allDocs.length > 0) {
      try {
        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({ apiKey: geminiKey });

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: { responseMimeType: "application/json", maxOutputTokens: 8192 },
        });

        const content = response.text;
        if (content) {
          const aiData = JSON.parse(content);
          res.json({ ...aiData, generatedAt: new Date().toISOString() });
          return;
        }
      } catch (aiErr) {
        req.log.error(aiErr, "Gemini insights failed, trying fallback");
      }
    }

    if (openaiKey && allDocs.length > 0) {
      try {
        const OpenAI = (await import("openai")).default;
        const openai = new OpenAI({ apiKey: openaiKey });

        const response = await openai.chat.completions.create({
          model: "gpt-5-mini",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        });

        const content = response.choices[0]?.message?.content;
        if (content) {
          const aiData = JSON.parse(content);
          res.json({ ...aiData, generatedAt: new Date().toISOString() });
          return;
        }
      } catch (aiErr) {
        req.log.error(aiErr, "AI insights failed, using rule-based");
      }
    }

    // Rule-based fallback
    const trends = [];
    const anomalies = [];
    const recommendations = [];

    if (allDocs.length === 0) {
      trends.push({ title: "No documents yet", description: "Upload your first invoice or credit note to start seeing insights.", severity: "info" as const, value: null });
    } else {
      trends.push({
        title: "Approval rate",
        description: `${approved.length} of ${allDocs.length} documents have been approved (${Math.round(approved.length / allDocs.length * 100)}%).`,
        severity: approved.length / allDocs.length > 0.7 ? "info" as const : "warning" as const,
        value: `${Math.round(approved.length / allDocs.length * 100)}%`,
      });

      if (topVendor) {
        trends.push({
          title: "Top vendor by spend",
          description: `${topVendor[0]} accounts for the highest spend at R${topVendor[1].toFixed(2)}.`,
          severity: "info" as const,
          value: `R${topVendor[1].toFixed(2)}`,
        });
      }

      if (duplicates.length > 0) {
        anomalies.push({
          title: "Duplicate documents detected",
          description: `${duplicates.length} duplicate document(s) found. Review and remove duplicates to avoid double payments.`,
          severity: "critical" as const,
          value: `${duplicates.length} duplicates`,
        });
      }

      if (rejected.length > allDocs.length * 0.2) {
        anomalies.push({
          title: "High rejection rate",
          description: `${Math.round(rejected.length / allDocs.length * 100)}% of documents are rejected. Review document quality standards.`,
          severity: "warning" as const,
          value: `${Math.round(rejected.length / allDocs.length * 100)}%`,
        });
      }

      if (pending.length > 10) {
        recommendations.push({
          title: "Clear approval backlog",
          description: `${pending.length} documents are pending approval. Consider assigning more reviewers.`,
          severity: "warning" as const,
          value: `${pending.length} pending`,
        });
      }

    }

    const summary = allDocs.length > 0
      ? `${allDocs.length} documents processed with R${totalAmount.toFixed(2)} in total approved spend. ${pending.length} documents are pending approval across the workflow. ${duplicates.length > 0 ? `${duplicates.length} duplicate(s) detected requiring attention.` : "No duplicates detected."}`
      : "No documents have been uploaded yet. Upload invoices and credit notes to start generating insights.";

    res.json({
      summary,
      trends,
      anomalies,
      recommendations,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error(err, "AI insights failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
