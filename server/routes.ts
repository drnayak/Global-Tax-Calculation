import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { format } from "date-fns";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === MASTERS ===

  app.get(api.organizations.list.path, async (req, res) => {
    const orgs = await storage.getOrganizations();
    res.json(orgs);
  });
  app.post(api.organizations.create.path, async (req, res) => {
    const input = api.organizations.create.input.parse(req.body);
    const org = await storage.createOrganization(input);
    res.status(201).json(org);
  });
  app.get(api.organizations.get.path, async (req, res) => {
    const org = await storage.getOrganization(Number(req.params.id));
    if (!org) return res.status(404).json({ message: "Organization not found" });
    res.json(org);
  });

  app.get(api.contacts.list.path, async (req, res) => {
    const contacts = await storage.getContacts();
    res.json(contacts);
  });
  app.post(api.contacts.create.path, async (req, res) => {
    const input = api.contacts.create.input.parse(req.body);
    const contact = await storage.createContact(input);
    res.status(201).json(contact);
  });

  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });
  app.post(api.products.create.path, async (req, res) => {
    const input = api.products.create.input.parse(req.body);
    const product = await storage.createProduct(input);
    res.status(201).json(product);
  });

  app.get(api.glAccounts.list.path, async (req, res) => {
    const accounts = await storage.getGlAccounts();
    res.json(accounts);
  });
  app.post(api.glAccounts.create.path, async (req, res) => {
    const input = api.glAccounts.create.input.parse(req.body);
    const account = await storage.createGlAccount(input);
    res.status(201).json(account);
  });

  app.get(api.taxRules.list.path, async (req, res) => {
    const rules = await storage.getTaxRules();
    res.json(rules);
  });
  app.post(api.taxRules.create.path, async (req, res) => {
    const input = api.taxRules.create.input.parse(req.body);
    const rule = await storage.createTaxRule(input);
    res.status(201).json(rule);
  });

  // === TRANSACTIONS ===

  app.get(api.invoices.list.path, async (req, res) => {
    const invoices = await storage.getInvoices();
    res.json(invoices);
  });
  
  app.get(api.invoices.get.path, async (req, res) => {
    const invoice = await storage.getInvoice(Number(req.params.id));
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    const items = await storage.getInvoiceItems(invoice.id);
    res.json({ ...invoice, items });
  });

  // CREATE INVOICE WITH AUTOMATED TAX & ACCOUNTING LOGIC
  app.post(api.invoices.create.path, async (req, res) => {
    const input = api.invoices.create.input.parse(req.body);
    
    // 1. Fetch Context
    const org = await storage.getOrganization(input.organizationId);
    const contact = await storage.getContact(input.contactId);
    if (!org || !contact) return res.status(400).json({ message: "Invalid Org or Contact" });

    // 2. Determine Tax Rules
    const allRules = await storage.getTaxRulesByCountry(org.country);
    let applicableRules = [];

    // Tax Logic
    if (org.country === 'IN') {
      // India Logic
      const isIntraState = org.state === contact.state;
      if (isIntraState) {
        // Intra-state: CGST + SGST (National rules or State-specific rules)
        applicableRules = allRules.filter(r => 
          r.ruleType === 'INTRA_STATE' && 
          (r.state === null || r.state === org.state)
        );
      } else {
        // Inter-state: IGST
        applicableRules = allRules.filter(r => r.ruleType === 'INTER_STATE');
      }
    } else if (org.country === 'CA') {
      // Canada Logic: Based on Buyer's (Contact's) Province
      // Rules usually ALWAYS apply if state matches contact state
      applicableRules = allRules.filter(r => 
        r.state === contact.state
      );
    }
    
    // 3. Calculate Totals
    let subtotal = 0;
    let totalTax = 0;
    const processedItems = [];

    for (const item of input.items) {
      const product = await storage.getProduct(item.productId);
      if (!product) continue;

      const unitPrice = item.unitPrice || Number(product.unitPrice);
      const lineAmount = unitPrice * item.quantity;
      const discount = item.discountAmount || 0;
      const taxableAmount = lineAmount - discount;
      
      subtotal += taxableAmount;

      // Calculate Tax for Line
      let lineTaxAmount = 0;
      const lineTaxDetails = [];

      for (const rule of applicableRules) {
        const amount = taxableAmount * (Number(rule.rate) / 100);
        lineTaxAmount += amount;
        lineTaxDetails.push({
          name: rule.taxName,
          rate: Number(rule.rate),
          amount: amount,
          glAccountId: rule.glAccountId
        });
      }

      totalTax += lineTaxAmount;
      const lineTotal = taxableAmount + lineTaxAmount;
      
      processedItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: unitPrice,
        discountAmount: discount,
        taxAmount: lineTaxAmount,
        taxDetails: lineTaxDetails,
        totalPrice: lineTotal
      });
    }

    const freight = input.freightAmount || 0;
    const grandTotal = subtotal + totalTax + freight;

    // 4. Save Invoice
    const invoice = await storage.insertInvoice({
      invoiceNumber: `INV-${Date.now()}`,
      date: new Date(input.date),
      type: input.type,
      organizationId: input.organizationId,
      contactId: input.contactId,
      subtotal: subtotal.toFixed(2),
      discountTotal: '0', // Can implement header discount later
      taxTotal: totalTax.toFixed(2),
      freightTotal: freight.toFixed(2),
      grandTotal: grandTotal.toFixed(2),
      status: 'POSTED'
    });

    for (const item of processedItems) {
      await storage.insertInvoiceItem({
        invoiceId: invoice.id,
        productId: item.productId,
        quantity: item.quantity.toString(),
        unitPrice: item.unitPrice.toString(),
        discountAmount: item.discountAmount.toString(),
        taxAmount: item.taxAmount.toFixed(2),
        taxDetails: item.taxDetails,
        totalPrice: item.totalPrice.toFixed(2)
      });
    }

    // 5. Automated Journal Entry
    const je = await storage.createJournalEntry({
      invoiceId: invoice.id,
      date: new Date(input.date),
      description: `${input.type} Invoice #${invoice.invoiceNumber}`
    });

    // Helper to find GL
    const getGl = async (code: string) => {
      const acc = await storage.getGlAccountByCode(code);
      if (!acc) throw new Error(`GL Account ${code} not found. Please seed data.`);
      return acc.id;
    };

    if (input.type === 'PURCHASE') {
      // Dr Purchase, Dr Freight, Dr Tax, Cr AP
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('PURCHASE'), debit: subtotal.toFixed(2), credit: 0 });
      if (freight > 0) {
        await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('FREIGHT'), debit: freight.toFixed(2), credit: 0 });
      }
      
      // Post Taxes (Grouped by GL)
      const taxByGl = new Map<number, number>();
      processedItems.flatMap(i => i.taxDetails).forEach((t: any) => {
         if (t.glAccountId) {
           const current = taxByGl.get(t.glAccountId) || 0;
           taxByGl.set(t.glAccountId, current + t.amount);
         }
      });
      for (const [glId, amount] of taxByGl.entries()) {
        await storage.createJournalLine({ journalEntryId: je.id, glAccountId: glId, debit: amount.toFixed(2), credit: 0 });
      }

      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('AP'), debit: 0, credit: grandTotal.toFixed(2) });

    } else {
      // SALES: Dr AR, Cr Sales, Cr Freight, Cr Tax
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('AR'), debit: grandTotal.toFixed(2), credit: 0 });
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('SALES'), debit: 0, credit: subtotal.toFixed(2) });
      if (freight > 0) {
        await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('FREIGHT'), debit: 0, credit: freight.toFixed(2) });
      }
      
      // Post Taxes
      const taxByGl = new Map<number, number>();
      processedItems.flatMap(i => i.taxDetails).forEach((t: any) => {
         if (t.glAccountId) {
           const current = taxByGl.get(t.glAccountId) || 0;
           taxByGl.set(t.glAccountId, current + t.amount);
         }
      });
      for (const [glId, amount] of taxByGl.entries()) {
        await storage.createJournalLine({ journalEntryId: je.id, glAccountId: glId, debit: 0, credit: amount.toFixed(2) });
      }
    }

    res.status(201).json(invoice);
  });

  app.get(api.journalEntries.list.path, async (req, res) => {
    const journals = await storage.getJournalEntries();
    res.json(journals);
  });

  await seedData();

  return httpServer;
}

async function seedData() {
  const orgs = await storage.getOrganizations();
  if (orgs.length > 0) return;

  console.log("Seeding Database...");

  // GL Accounts
  const salesGl = await storage.createGlAccount({ code: 'SALES', name: 'Sales Revenue', type: 'REVENUE', subType: 'SALES' });
  const purchaseGl = await storage.createGlAccount({ code: 'PURCHASE', name: 'Purchase Expense', type: 'EXPENSE', subType: 'PURCHASE' });
  const apGl = await storage.createGlAccount({ code: 'AP', name: 'Accounts Payable', type: 'LIABILITY', subType: 'AP' });
  const arGl = await storage.createGlAccount({ code: 'AR', name: 'Accounts Receivable', type: 'ASSET', subType: 'AR' });
  const freightGl = await storage.createGlAccount({ code: 'FREIGHT', name: 'Freight Charges', type: 'EXPENSE', subType: 'EXPENSE' });
  
  // Tax GLs
  const cgstIn = await storage.createGlAccount({ code: 'CGST_IN', name: 'Input CGST', type: 'ASSET', subType: 'INPUT_TAX' });
  const sgstIn = await storage.createGlAccount({ code: 'SGST_IN', name: 'Input SGST', type: 'ASSET', subType: 'INPUT_TAX' });
  const igstIn = await storage.createGlAccount({ code: 'IGST_IN', name: 'Input IGST', type: 'ASSET', subType: 'INPUT_TAX' });
  const cgstOut = await storage.createGlAccount({ code: 'CGST_OUT', name: 'Output CGST', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const sgstOut = await storage.createGlAccount({ code: 'SGST_OUT', name: 'Output SGST', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const igstOut = await storage.createGlAccount({ code: 'IGST_OUT', name: 'Output IGST', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  
  const hstOut = await storage.createGlAccount({ code: 'HST_OUT', name: 'HST Payable', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const pstOut = await storage.createGlAccount({ code: 'PST_OUT', name: 'PST Payable', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const gstOutCA = await storage.createGlAccount({ code: 'GST_OUT_CA', name: 'GST Payable (CA)', type: 'LIABILITY', subType: 'TAX_PAYABLE' });

  // Tax Rules
  // India
  await storage.createTaxRule({ country: 'IN', ruleType: 'INTRA_STATE', taxName: 'CGST', rate: '9.0', glAccountId: cgstOut.id });
  await storage.createTaxRule({ country: 'IN', ruleType: 'INTRA_STATE', taxName: 'SGST', rate: '9.0', glAccountId: sgstOut.id });
  await storage.createTaxRule({ country: 'IN', ruleType: 'INTER_STATE', taxName: 'IGST', rate: '18.0', glAccountId: igstOut.id });
  
  // Canada (Ontario - HST 13%)
  await storage.createTaxRule({ country: 'CA', state: 'ON', ruleType: 'ALWAYS', taxName: 'HST', rate: '13.0', glAccountId: hstOut.id });
  // Canada (British Columbia - GST 5% + PST 7%)
  await storage.createTaxRule({ country: 'CA', state: 'BC', ruleType: 'ALWAYS', taxName: 'GST', rate: '5.0', glAccountId: gstOutCA.id });
  await storage.createTaxRule({ country: 'CA', state: 'BC', ruleType: 'ALWAYS', taxName: 'PST', rate: '7.0', glAccountId: pstOut.id });

  // Organizations
  await storage.createOrganization({ name: 'Jeeva Organic India Pvt Ltd', country: 'IN', state: 'OD', gstin: '21AAACJ1234A1Z5' });
  await storage.createOrganization({ name: 'Greenjeeva Canada Inc', country: 'CA', state: 'ON', gstin: '123456789 RT0001' });

  // Contacts
  await storage.createContact({ name: 'Local Customer Odisha', type: 'CUSTOMER', country: 'IN', state: 'OD' });
  await storage.createContact({ name: 'Interstate Customer Delhi', type: 'CUSTOMER', country: 'IN', state: 'DL' });
  await storage.createContact({ name: 'Canada Customer Ontario', type: 'CUSTOMER', country: 'CA', state: 'ON' });
  await storage.createContact({ name: 'Canada Customer BC', type: 'CUSTOMER', country: 'CA', state: 'BC' });

  // Products
  await storage.createProduct({ name: 'Ashwagandha Powder', unitPrice: '1000', hsnCode: '1234' });
  await storage.createProduct({ name: 'Turmeric Extract', unitPrice: '1500', hsnCode: '5678' });
  
  console.log("Seeding Complete.");
}
