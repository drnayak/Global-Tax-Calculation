import { z } from 'zod';
import { 
  insertOrganizationSchema, 
  insertContactSchema, 
  insertProductSchema, 
  insertGlAccountSchema, 
  insertTaxRuleSchema,
  organizations,
  contacts,
  products,
  glAccounts,
  taxRules,
  invoices,
  journalEntries
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  // Masters
  organizations: {
    list: {
      method: 'GET' as const,
      path: '/api/organizations',
      responses: { 200: z.array(z.custom<typeof organizations.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/organizations',
      input: insertOrganizationSchema,
      responses: { 201: z.custom<typeof organizations.$inferSelect>(), 400: errorSchemas.validation },
    },
    get: {
      method: 'GET' as const,
      path: '/api/organizations/:id',
      responses: { 200: z.custom<typeof organizations.$inferSelect>(), 404: errorSchemas.notFound },
    },
  },
  
  contacts: {
    list: {
      method: 'GET' as const,
      path: '/api/contacts',
      responses: { 200: z.array(z.custom<typeof contacts.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/contacts',
      input: insertContactSchema,
      responses: { 201: z.custom<typeof contacts.$inferSelect>(), 400: errorSchemas.validation },
    },
  },

  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products',
      responses: { 200: z.array(z.custom<typeof products.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/products',
      input: insertProductSchema,
      responses: { 201: z.custom<typeof products.$inferSelect>(), 400: errorSchemas.validation },
    },
  },

  glAccounts: {
    list: {
      method: 'GET' as const,
      path: '/api/gl-accounts',
      responses: { 200: z.array(z.custom<typeof glAccounts.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/gl-accounts',
      input: insertGlAccountSchema,
      responses: { 201: z.custom<typeof glAccounts.$inferSelect>(), 400: errorSchemas.validation },
    },
  },

  taxRules: {
    list: {
      method: 'GET' as const,
      path: '/api/tax-rules',
      responses: { 200: z.array(z.custom<typeof taxRules.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tax-rules',
      input: insertTaxRuleSchema,
      responses: { 201: z.custom<typeof taxRules.$inferSelect>(), 400: errorSchemas.validation },
    },
  },

  // Transactions
  invoices: {
    list: {
      method: 'GET' as const,
      path: '/api/invoices',
      responses: { 200: z.array(z.custom<typeof invoices.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/invoices',
      // We accept a simplified input, backend calculates taxes
      input: z.object({
        type: z.enum(['SALES', 'PURCHASE']),
        organizationId: z.number(),
        contactId: z.number(),
        date: z.string(),
        items: z.array(z.object({
          productId: z.number(),
          quantity: z.number(),
          unitPrice: z.number(), // Override or default
          discountAmount: z.number().optional(),
        })),
        freightAmount: z.number().optional(),
      }),
      responses: { 201: z.custom<typeof invoices.$inferSelect>(), 400: errorSchemas.validation },
    },
    get: {
      method: 'GET' as const,
      path: '/api/invoices/:id',
      responses: { 200: z.custom<typeof invoices.$inferSelect>(), 404: errorSchemas.notFound },
    },
  },

  journalEntries: {
    list: {
      method: 'GET' as const,
      path: '/api/journals',
      responses: { 200: z.array(z.custom<typeof journalEntries.$inferSelect>()) },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
