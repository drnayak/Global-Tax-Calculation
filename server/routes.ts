import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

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

  app.post(api.invoices.create.path, async (req, res) => {
    const input = api.invoices.create.input.parse(req.body);
    
    const org = await storage.getOrganization(input.organizationId);
    const contact = await storage.getContact(input.contactId);
    if (!org || !contact) return res.status(400).json({ message: "Invalid Org or Contact" });

    const allRules = await storage.getTaxRulesByCountry(org.country);
    
    let subtotal = 0;
    let totalTax = 0;
    const processedItems = [];

    for (const item of input.items) {
      const product = await storage.getProduct(item.productId);
      if (!product) continue;

      // Determine applicable rules for this specific product
      let applicableRules = [];
      if (org.country === 'IN') {
        const isIntraState = org.state === contact.state;
        applicableRules = allRules.filter(r => 
          (isIntraState ? r.ruleType === 'INTRA_STATE' : r.ruleType === 'INTER_STATE') && 
          (r.state === null || r.state === org.state)
        );
      } else if (org.country === 'CA') {
        applicableRules = allRules.filter(r => r.state === contact.state);
      } else {
        // Default rule for US or others
        applicableRules = allRules.filter(r => r.ruleType === 'ALWAYS' && (r.state === null || r.state === contact.state));
      }

      // Filter by product category if rule is specific
      applicableRules = applicableRules.filter(r => {
        if (!r.isProductCategorySpecific) return true;
        const categories = (r.applicableCategories as string[]) || [];
        return categories.includes(product.category || 'NON-GROCERY');
      });

      const unitPrice = item.unitPrice || Number(product.unitPrice);
      const lineAmount = unitPrice * item.quantity;
      const discount = item.discountAmount || 0;
      const taxableAmount = lineAmount - discount;
      
      subtotal += taxableAmount;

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
      processedItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: unitPrice,
        discountAmount: discount,
        taxAmount: lineTaxAmount,
        taxDetails: lineTaxDetails,
        totalPrice: taxableAmount + lineTaxAmount
      });
    }

    const freight = input.freightAmount || 0;
    
    // Apply tax on freight if applicable (standard behavior for GST/HST)
    // For simplicity, we apply the weighted average tax rate of items to freight or use a specific rule.
    // Here we use the first applicable rule found for the country to calculate freight tax as per Canadian GST requirement.
    let freightTax = 0;
    const freightTaxDetails = [];
    if (org.country === 'CA' || org.country === 'IN') {
       // Find basic GST/HST rule for freight
       const basicRule = allRules.find(r => r.taxName.includes('GST') || r.taxName.includes('HST'));
       if (basicRule) {
         freightTax = freight * (Number(basicRule.rate) / 100);
         freightTaxDetails.push({
           name: basicRule.taxName + " (Freight)",
           rate: Number(basicRule.rate),
           amount: freightTax,
           glAccountId: basicRule.glAccountId
         });
       }
    }

    totalTax += freightTax;
    const grandTotal = subtotal + totalTax + freight;

    const invoice = await storage.insertInvoice({
      invoiceNumber: `INV-${Date.now()}`,
      date: new Date(input.date),
      type: input.type,
      organizationId: input.organizationId,
      contactId: input.contactId,
      subtotal: subtotal.toFixed(2),
      discountTotal: '0',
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

    const je = await storage.createJournalEntry({
      invoiceId: invoice.id,
      date: new Date(input.date),
      description: `${input.type} Invoice #${invoice.invoiceNumber}`
    });

    const getGl = async (code: string) => {
      const acc = await storage.getGlAccountByCode(code);
      if (!acc) throw new Error(`GL Account ${code} not found.`);
      return acc.id;
    };

    if (input.type === 'PURCHASE') {
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('PURCHASE'), debit: subtotal.toFixed(2), credit: 0 });
      if (freight > 0) await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('FREIGHT'), debit: (freight + freightTax).toFixed(2), credit: 0 });
      
      const taxByGl = new Map<number, number>();
      processedItems.flatMap(i => i.taxDetails).forEach((t: any) => {
         if (t.glAccountId) taxByGl.set(t.glAccountId, (taxByGl.get(t.glAccountId) || 0) + t.amount);
      });
      for (const [glId, amount] of taxByGl.entries()) {
        await storage.createJournalLine({ journalEntryId: je.id, glAccountId: glId, debit: amount.toFixed(2), credit: 0 });
      }
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('AP'), debit: 0, credit: grandTotal.toFixed(2) });
    } else {
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('AR'), debit: grandTotal.toFixed(2), credit: 0 });
      await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('SALES'), debit: 0, credit: subtotal.toFixed(2) });
      if (freight > 0) await storage.createJournalLine({ journalEntryId: je.id, glAccountId: await getGl('FREIGHT'), debit: 0, credit: (freight + freightTax).toFixed(2) });
      
      const taxByGl = new Map<number, number>();
      processedItems.flatMap(i => i.taxDetails).forEach((t: any) => {
         if (t.glAccountId) taxByGl.set(t.glAccountId, (taxByGl.get(t.glAccountId) || 0) + t.amount);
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

  const salesGl = await storage.createGlAccount({ code: 'SALES', name: 'Sales Revenue', type: 'REVENUE', subType: 'SALES' });
  const purchaseGl = await storage.createGlAccount({ code: 'PURCHASE', name: 'Purchase Expense', type: 'EXPENSE', subType: 'PURCHASE' });
  const apGl = await storage.createGlAccount({ code: 'AP', name: 'Accounts Payable', type: 'LIABILITY', subType: 'AP' });
  const arGl = await storage.createGlAccount({ code: 'AR', name: 'Accounts Receivable', type: 'ASSET', subType: 'AR' });
  const freightGl = await storage.createGlAccount({ code: 'FREIGHT', name: 'Freight Charges', type: 'EXPENSE', subType: 'EXPENSE' });
  
  const cgstOut = await storage.createGlAccount({ code: 'CGST_OUT', name: 'Output CGST', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const sgstOut = await storage.createGlAccount({ code: 'SGST_OUT', name: 'Output SGST', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const igstOut = await storage.createGlAccount({ code: 'IGST_OUT', name: 'Output IGST', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const hstOut = await storage.createGlAccount({ code: 'HST_OUT', name: 'HST Payable', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const pstOut = await storage.createGlAccount({ code: 'PST_OUT', name: 'PST Payable', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const gstOutCA = await storage.createGlAccount({ code: 'GST_OUT_CA', name: 'GST Payable (CA)', type: 'LIABILITY', subType: 'TAX_PAYABLE' });
  const usSalesTax = await storage.createGlAccount({ code: 'US_SALES_TAX', name: 'US Sales Tax Payable', type: 'LIABILITY', subType: 'TAX_PAYABLE' });

  // India
  await storage.createTaxRule({ country: 'IN', ruleType: 'INTRA_STATE', taxName: 'CGST', rate: '9.0', glAccountId: cgstOut.id });
  await storage.createTaxRule({ country: 'IN', ruleType: 'INTRA_STATE', taxName: 'SGST', rate: '9.0', glAccountId: sgstOut.id });
  await storage.createTaxRule({ country: 'IN', ruleType: 'INTER_STATE', taxName: 'IGST', rate: '18.0', glAccountId: igstOut.id });
  
  // Canada (Grocery/Non-Grocery Logic)
  // Manitoba: GST 5%, PST 8% for NON-GROCERY
  await storage.createTaxRule({ country: 'CA', state: 'MB', ruleType: 'ALWAYS', taxName: 'GST', rate: '5.0', glAccountId: gstOutCA.id, isProductCategorySpecific: true, applicableCategories: ['NON-GROCERY'] });
  await storage.createTaxRule({ country: 'CA', state: 'MB', ruleType: 'ALWAYS', taxName: 'PST', rate: '8.0', glAccountId: pstOut.id, isProductCategorySpecific: true, applicableCategories: ['NON-GROCERY'] });
  // Grocery has 0% (no rules or 0% rule)
  
  // USA Rule
  await storage.createTaxRule({ country: 'US', ruleType: 'ALWAYS', taxName: 'Sales Tax', rate: '8.0', glAccountId: usSalesTax.id });

  await storage.createOrganization({ name: 'Jeeva Organic India', country: 'IN', state: 'OD' });
  await storage.createOrganization({ name: 'Greenjeeva Canada', country: 'CA', state: 'MB' });
  await storage.createOrganization({ name: 'ERP US Entity', country: 'US', state: 'NY' });

  await storage.createContact({ name: 'Manitoba Customer', type: 'CUSTOMER', country: 'CA', state: 'MB' });
  await storage.createContact({ name: 'US Customer NY', type: 'CUSTOMER', country: 'US', state: 'NY' });

  await storage.createProduct({ name: 'Electronics Item', unitPrice: '1000', category: 'NON-GROCERY' });
  await storage.createProduct({ name: 'Fresh Vegetables', unitPrice: '500', category: 'GROCERY' });
}
