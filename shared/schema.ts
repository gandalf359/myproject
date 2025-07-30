import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, boolean, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const menuItems = pgTable("menu_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nameBg: text("name_bg").notNull(),
  nameEn: text("name_en").notNull(),
  descriptionBg: text("description_bg").notNull(),
  descriptionEn: text("description_en").notNull(),
  priceBgn: decimal("price_bgn", { precision: 8, scale: 2 }).notNull(),
  priceEur: decimal("price_eur", { precision: 8, scale: 2 }).notNull(),
  category: text("category").notNull(), // 'menu' or 'drinks'
  imageUrl: text("image_url"),
  available: boolean("available").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fontFamily: text("font_family").notNull().default("Inter"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertMenuItemSchema = createInsertSchema(menuItems).omit({
  id: true,
}).extend({
  priceBgn: z.string().transform(val => parseFloat(val)),
  priceEur: z.string().transform(val => parseFloat(val)),
});

export const updateMenuItemSchema = insertMenuItemSchema.partial().extend({
  id: z.string(),
  available: z.boolean().optional(),
});

export const insertSettingsSchema = createInsertSchema(settings).omit({
  id: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;
export type UpdateMenuItem = z.infer<typeof updateMenuItemSchema>;
export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
