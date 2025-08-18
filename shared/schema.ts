import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, integer, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  olb_id: varchar("olb_id", { length: 8 }).notNull().unique(),
  phone: text("phone"),
  face_id: text("face_id"),
  is_verified: boolean("is_verified").default(false),
  created_at: timestamp("created_at").defaultNow(),
});

export const verification_sessions = pgTable("verification_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: varchar("user_id").references(() => users.id),
  session_type: text("session_type").notNull(), // 'first_visit' | 'returning_visit'
  current_step: text("current_step").notNull(), // 'name' | 'olb_id' | 'otp' | 'face_enrollment' | 'face_verification' | 'complete'
  otp_code: varchar("otp_code", { length: 6 }),
  otp_attempts: integer("otp_attempts").default(0),
  otp_expires_at: timestamp("otp_expires_at"),
  face_confidence: decimal("face_confidence", { precision: 3, scale: 2 }),
  is_complete: boolean("is_complete").default(false),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const conversation_messages = pgTable("conversation_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  session_id: varchar("session_id").references(() => verification_sessions.id),
  sender: text("sender").notNull(), // 'assistant' | 'user'
  message: text("message").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const account_balances = pgTable("account_balances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user_id: varchar("user_id").references(() => users.id),
  balance: decimal("balance", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default('GBP'),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  name: true,
  olb_id: true,
  phone: true,
});

export const insertVerificationSessionSchema = createInsertSchema(verification_sessions).pick({
  user_id: true,
  session_type: true,
  current_step: true,
});

export const insertConversationMessageSchema = createInsertSchema(conversation_messages).pick({
  session_id: true,
  sender: true,
  message: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertVerificationSession = z.infer<typeof insertVerificationSessionSchema>;
export type VerificationSession = typeof verification_sessions.$inferSelect;
export type InsertConversationMessage = z.infer<typeof insertConversationMessageSchema>;
export type ConversationMessage = typeof conversation_messages.$inferSelect;
export type AccountBalance = typeof account_balances.$inferSelect;
