import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { insertGlAccountSchema, insertTaxRuleSchema } from "@shared/schema";
import { z } from "zod";

type InsertGlAccount = z.infer<typeof insertGlAccountSchema>;
type InsertTaxRule = z.infer<typeof insertTaxRuleSchema>;

// GL Accounts
export function useGlAccounts() {
  return useQuery({
    queryKey: [api.glAccounts.list.path],
    queryFn: async () => {
      const res = await fetch(api.glAccounts.list.path);
      if (!res.ok) throw new Error("Failed to fetch GL accounts");
      return api.glAccounts.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateGlAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertGlAccount) => {
      const res = await fetch(api.glAccounts.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create GL account");
      return api.glAccounts.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.glAccounts.list.path] });
    },
  });
}

// Tax Rules
export function useTaxRules() {
  return useQuery({
    queryKey: [api.taxRules.list.path],
    queryFn: async () => {
      const res = await fetch(api.taxRules.list.path);
      if (!res.ok) throw new Error("Failed to fetch tax rules");
      return api.taxRules.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateTaxRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertTaxRule) => {
      const payload = { ...data, rate: String(data.rate) };
      const res = await fetch(api.taxRules.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to create tax rule");
      return api.taxRules.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.taxRules.list.path] });
    },
  });
}

// Journals
export function useJournals() {
  return useQuery({
    queryKey: [api.journalEntries.list.path],
    queryFn: async () => {
      const res = await fetch(api.journalEntries.list.path);
      if (!res.ok) throw new Error("Failed to fetch journals");
      return api.journalEntries.list.responses[200].parse(await res.json());
    },
  });
}
