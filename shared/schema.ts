import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const candidates = pgTable("candidates", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  testToken: text("test_token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  status: text("status").notNull().default("pending"), // pending, in_progress, completed, expired
});

export const testSessions = pgTable("test_sessions", {
  id: serial("id").primaryKey(),
  candidateId: integer("candidate_id").references(() => candidates.id).notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  responses: jsonb("responses").notNull(), // Store all question responses
  latencies: jsonb("latencies").notNull(), // Store response times
  primaryPsychopathyScore: integer("primary_psychopathy_score"),
  secondaryPsychopathyScore: integer("secondary_psychopathy_score"),
  totalScore: integer("total_score"),
  currentPage: integer("current_page").default(0).notNull(),
  timeRemaining: integer("time_remaining").default(600).notNull(), // 10 minutes in seconds
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCandidateSchema = createInsertSchema(candidates).pick({
  firstName: true,
  lastName: true,
  email: true,
}).extend({
  firstName: z.string().min(1, "First name is required").trim(),
  lastName: z.string().min(1, "Last name is required").trim(),
  email: z.string().min(1, "Email address is required").email("Please enter a valid email address").trim(),
});

export const insertTestSessionSchema = createInsertSchema(testSessions).pick({
  candidateId: true,
  responses: true,
  latencies: true,
  currentPage: true,
  timeRemaining: true,
});

export const updateTestSessionSchema = createInsertSchema(testSessions).pick({
  responses: true,
  latencies: true,
  currentPage: true,
  timeRemaining: true,
  completedAt: true,
  primaryPsychopathyScore: true,
  secondaryPsychopathyScore: true,
  totalScore: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCandidate = z.infer<typeof insertCandidateSchema>;
export type Candidate = typeof candidates.$inferSelect;
export type InsertTestSession = z.infer<typeof insertTestSessionSchema>;
export type UpdateTestSession = z.infer<typeof updateTestSessionSchema>;
export type TestSession = typeof testSessions.$inferSelect;
