import { pgTable, serial, integer, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const approvalActionEnum = pgEnum("approval_action", ["approved", "rejected"]);

export const approvalStepsTable = pgTable("approval_steps", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").notNull(),
  step: integer("step").notNull(),
  stepName: text("step_name").notNull(),
  action: approvalActionEnum("action").notNull(),
  actorId: text("actor_id").notNull(),
  actorName: text("actor_name").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertApprovalStepSchema = createInsertSchema(approvalStepsTable).omit({ id: true, createdAt: true });
export type InsertApprovalStep = z.infer<typeof insertApprovalStepSchema>;
export type ApprovalStep = typeof approvalStepsTable.$inferSelect;
