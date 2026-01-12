import { db } from "./db";
import { 
  organizations, contacts, products, glAccounts, taxRules, invoices, invoiceItems, journalEntries, journalLines,
  type Organization, type Contact, type Product, type GlAccount, type TaxRule, type Invoice, type InvoiceItem, type JournalEntry,
  type CreateInvoiceRequest,
  insertOrganizationSchema, insertContactSchema, insertProductSchema, insertGlAccountSchema, insertTaxRuleSchema
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Masters
  getOrganizations(): Promise<Organization[]>;
  getOrganization(id: number): Promise<Organization | undefined>;
  createOrganization(org: unknown): Promise<Organization>;

  getContacts(): Promise<Contact[]>;
  getContact(id: number): Promise<Contact | undefined>;
  createContact(contact: unknown): Promise<Contact>;

  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: unknown): Promise<Product>;

  getGlAccounts(): Promise<GlAccount[]>;
  getGlAccountByCode(code: string): Promise<GlAccount | undefined>;
  createGlAccount(account: unknown): Promise<GlAccount>;

  getTaxRules(): Promise<TaxRule[]>;
  getTaxRulesByCountry(country: string): Promise<TaxRule[]>;
  createTaxRule(rule: unknown): Promise<TaxRule>;

  // Transactions
  getInvoices(): Promise<Invoice[]>;
  getInvoice(id: number): Promise<Invoice | undefined>;
  getInvoiceItems(invoiceId: number): Promise<InvoiceItem[]>;
  // createInvoice handled in routes for complex logic, but we need raw insert methods
  insertInvoice(invoice: unknown): Promise<Invoice>;
  insertInvoiceItem(item: unknown): Promise<InvoiceItem>;
  
  getJournalEntries(): Promise<(JournalEntry & { lines: any[] })[]>;
  createJournalEntry(entry: unknown): Promise<JournalEntry>;
  createJournalLine(line: unknown): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Organizations
  async getOrganizations(): Promise<Organization[]> {
    return await db.select().from(organizations);
  }
  async getOrganization(id: number): Promise<Organization | undefined> {
    const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
    return org;
  }
  async createOrganization(org: any): Promise<Organization> {
    const [newOrg] = await db.insert(organizations).values(org).returning();
    return newOrg;
  }

  // Contacts
  async getContacts(): Promise<Contact[]> {
    return await db.select().from(contacts);
  }
  async getContact(id: number): Promise<Contact | undefined> {
    const [c] = await db.select().from(contacts).where(eq(contacts.id, id));
    return c;
  }
  async createContact(contact: any): Promise<Contact> {
    const [newContact] = await db.insert(contacts).values(contact).returning();
    return newContact;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }
  async getProduct(id: number): Promise<Product | undefined> {
    const [p] = await db.select().from(products).where(eq(products.id, id));
    return p;
  }
  async createProduct(product: any): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  // GL Accounts
  async getGlAccounts(): Promise<GlAccount[]> {
    return await db.select().from(glAccounts);
  }
  async getGlAccountByCode(code: string): Promise<GlAccount | undefined> {
    const [acc] = await db.select().from(glAccounts).where(eq(glAccounts.code, code));
    return acc;
  }
  async createGlAccount(account: any): Promise<GlAccount> {
    const [newAcc] = await db.insert(glAccounts).values(account).returning();
    return newAcc;
  }

  // Tax Rules
  async getTaxRules(): Promise<TaxRule[]> {
    return await db.select().from(taxRules);
  }
  async getTaxRulesByCountry(country: string): Promise<TaxRule[]> {
    return await db.select().from(taxRules).where(eq(taxRules.country, country));
  }
  async createTaxRule(rule: any): Promise<TaxRule> {
    const [newRule] = await db.insert(taxRules).values(rule).returning();
    return newRule;
  }

  // Invoices
  async getInvoices(): Promise<Invoice[]> {
    return await db.select().from(invoices).orderBy(desc(invoices.date));
  }
  async getInvoice(id: number): Promise<Invoice | undefined> {
    const [inv] = await db.select().from(invoices).where(eq(invoices.id, id));
    return inv;
  }
  async getInvoiceItems(invoiceId: number): Promise<InvoiceItem[]> {
    return await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
  }
  async insertInvoice(invoice: any): Promise<Invoice> {
    const [newInv] = await db.insert(invoices).values(invoice).returning();
    return newInv;
  }
  async insertInvoiceItem(item: any): Promise<InvoiceItem> {
    const [newItem] = await db.insert(invoiceItems).values(item).returning();
    return newItem;
  }

  // Journals
  async getJournalEntries(): Promise<(JournalEntry & { lines: any[] })[]> {
    const entries = await db.select().from(journalEntries).orderBy(desc(journalEntries.date));
    const results = [];
    for (const entry of entries) {
      const lines = await db.select().from(journalLines).where(eq(journalLines.journalEntryId, entry.id));
      results.push({ ...entry, lines });
    }
    return results;
  }
  async createJournalEntry(entry: any): Promise<JournalEntry> {
    const [newEntry] = await db.insert(journalEntries).values(entry).returning();
    return newEntry;
  }
  async createJournalLine(line: any): Promise<void> {
    await db.insert(journalLines).values(line);
  }
}

export const storage = new DatabaseStorage();
