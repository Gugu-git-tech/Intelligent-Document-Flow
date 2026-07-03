import { pgTable, serial, text, integer, numeric, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const documentTypeEnum = pgEnum("document_type", ["invoice", "credit_note"]);
export const workflowStatusEnum = pgEnum("workflow_status", ["pending", "in_review", "approved", "rejected"]);
export const extractionStatusEnum = pgEnum("extraction_status", ["pending", "processing", "completed", "failed"]);

export const documentsTable = pgTable("documents", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  filePath: text("file_path"),
  documentType: documentTypeEnum("document_type").notNull(),
  uploadedBy: text("uploaded_by").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  workflowStatus: workflowStatusEnum("workflow_status").default("pending").notNull(),
  currentStep: integer("current_step").default(1).notNull(),
  vendorName: text("vendor_name"),
  invoiceNumber: text("invoice_number"),
  invoiceDate: text("invoice_date"),
  amount: numeric("amount", { precision: 12, scale: 2 }),
  vatAmount: numeric("vat_amount", { precision: 12, scale: 2 }),
  currency: text("currency").default("ZAR"),
  confidenceScore: numeric("confidence_score", { precision: 5, scale: 2 }),
  extractionStatus: extractionStatusEnum("extraction_status").default("pending").notNull(),
  isDuplicate: boolean("is_duplicate").default(false).notNull(),
  duplicateOfId: integer("duplicate_of_id"),
  notes: text("notes"),
});

export const insertDocumentSchema = createInsertSchema(documentsTable).omit({ id: true, uploadedAt: true });
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documentsTable.$inferSelect;
