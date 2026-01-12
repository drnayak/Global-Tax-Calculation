import { pgTable, text, serial, numeric, timestamp, boolean, date, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === MASTER DATA ===

// My Organization (The Entity)
export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  country: text("country").notNull(), // 'IN', 'CA', 'US'
  state: text("state").notNull(),     // State/Province Code
  gstin: text("gstin"),               // Tax ID
  isSez: boolean("is_sez").default(false),
});

// Contacts (Customers & Vendors)
export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'CUSTOMER', 'VENDOR'
  country: text("country").notNull(),
  state: text("state").notNull(),
  gstin: text("gstin"),
  address: text("address"),
  isSez: boolean("is_sez").default(false),
});

// Products
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: text("sku"),
  hsnCode: text("hsn_code"),
  unitPrice: numeric("unit_price").notNull(),
  description: text("description"),
  category: text("category").default('NON-GROCERY'), // 'GROCERY' or 'NON-GROCERY'
});

// GL Accounts (Chart of Accounts)
export const glAccounts = pgTable("gl_accounts", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'
  subType: text("sub_type"), // 'TAX_PAYABLE', 'INPUT_TAX', 'SALES', 'PURCHASE', 'AR', 'AP'
});

// Tax Rules Configuration
export const taxRules = pgTable("tax_rules", {
  id: serial("id").primaryKey(),
  country: text("country").notNull(),      // Applies to this country
  state: text("state"),                    // Specific state or null for all/national
  ruleType: text("rule_type").notNull(),   // 'INTRA_STATE', 'INTER_STATE', 'ALWAYS'
  taxName: text("tax_name").notNull(),     // 'CGST', 'SGST', 'IGST', 'HST', 'PST'
  rate: numeric("rate").notNull(),         // Percentage (e.g., 9.00)
  glAccountId: serial("gl_account_id").references(() => glAccounts.id), // Link to GL for auto-posting
  isProductCategorySpecific: boolean("is_product_category_specific").default(false),
  applicableCategories: jsonb("applicable_categories"), // e.g. ["NON-GROCERY"]
});

// === TRANSACTIONS ===

// Invoices (Header)
export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull(),
  date: date("date").notNull(),
  type: text("type").notNull(), // 'SALES', 'PURCHASE'
  organizationId: serial("organization_id").references(() => organizations.id),
  contactId: serial("contact_id").references(() => contacts.id),
  
  // Amounts
  subtotal: numeric("subtotal").notNull(),
  discountTotal: numeric("discount_total").default('0'),
  taxTotal: numeric("tax_total").notNull(),
  freightTotal: numeric("freight_total").default('0'),
  grandTotal: numeric("grand_total").notNull(),
  
  status: text("status").default('DRAFT'), // DRAFT, POSTED
  createdAt: timestamp("created_at").defaultNow(),
});

// Invoice Line Items
export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: serial("invoice_id").references(() => invoices.id),
  productId: serial("product_id").references(() => products.id),
  
  quantity: numeric("quantity").notNull(),
  unitPrice: numeric("unit_price").notNull(),
  discountAmount: numeric("discount_amount").default('0'),
  
  // Tax breakdown snapshot for this line
  taxAmount: numeric("tax_amount").notNull(),
  taxDetails: jsonb("tax_details"), // e.g. [{"name": "CGST", "rate": 9, "amount": 90}]
  
  totalPrice: numeric("total_price").notNull(),
});

// Journal Entries (Financial Impact)
export const journalEntries = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  invoiceId: serial("invoice_id").references(() => invoices.id),
  date: date("date").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const journalLines = pgTable("journal_lines", {
  id: serial("id").primaryKey(),
  journalEntryId: serial("journal_entry_id").references(() => journalEntries.id),
  glAccountId: serial("gl_account_id").references(() => glAccounts.id),
  debit: numeric("debit").default('0'),
  credit: numeric("credit").default('0'),
});

// === RELATIONS ===
export const organizationsRelations = relations(organizations, ({ many }) => ({
  invoices: many(invoices),
}));

export const contactsRelations = relations(contacts, ({ many }) => ({
  invoices: many(invoices),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  organization: one(organizations, { fields: [invoices.organizationId], references: [organizations.id] }),
  contact: one(contacts, { fields: [invoices.contactId], references: [contacts.id] }),
  items: many(invoiceItems),
  journalEntry: one(journalEntries, { fields: [invoices.id], references: [journalEntries.invoiceId] }),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, { fields: [invoiceItems.invoiceId], references: [invoices.id] }),
  product: one(products, { fields: [invoiceItems.productId], references: [products.id] }),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one, many }) => ({
  invoice: one(invoices, { fields: [journalEntries.invoiceId], references: [invoices.id] }),
  lines: many(journalLines),
}));

export const journalLinesRelations = relations(journalLines, ({ one }) => ({
  entry: one(journalEntries, { fields: [journalLines.journalEntryId], references: [journalEntries.id] }),
  account: one(glAccounts, { fields: [journalLines.glAccountId], references: [glAccounts.id] }),
}));

export const taxRulesRelations = relations(taxRules, ({ one }) => ({
  glAccount: one(glAccounts, { fields: [taxRules.glAccountId], references: [glAccounts.id] }),
}));

// === ZOD SCHEMAS ===
export const insertOrganizationSchema = createInsertSchema(organizations).omit({ id: true });
export const insertContactSchema = createInsertSchema(contacts).omit({ id: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export const insertGlAccountSchema = createInsertSchema(glAccounts).omit({ id: true });
export const insertTaxRuleSchema = createInsertSchema(taxRules).omit({ id: true });

export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertInvoiceItemSchema = createInsertSchema(invoiceItems).omit({ id: true });

// Types
export type Organization = typeof organizations.$inferSelect;
export type Contact = typeof contacts.$inferSelect;
export type Product = typeof products.$inferSelect;
export type GlAccount = typeof glAccounts.$inferSelect;
export type TaxRule = typeof taxRules.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type JournalEntry = typeof journalEntries.$inferSelect;
export type JournalLine = typeof journalLines.$inferSelect;

// Request Types
export type CreateInvoiceRequest = z.infer<typeof insertInvoiceSchema> & {
  items: (z.infer<typeof insertInvoiceItemSchema> & {
    productId: number;
  })[];
};
