import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type Organization } from "@shared/routes";
import { insertOrganizationSchema } from "@shared/schema";
import { z } from "zod";

type InsertOrganization = z.infer<typeof insertOrganizationSchema>;

export function useOrganizations() {
  return useQuery({
    queryKey: [api.organizations.list.path],
    queryFn: async () => {
      const res = await fetch(api.organizations.list.path);
      if (!res.ok) throw new Error("Failed to fetch organizations");
      return api.organizations.list.responses[200].parse(await res.json());
    },
  });
}

export function useOrganization(id: number) {
  return useQuery({
    queryKey: [api.organizations.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(api.organizations.get.path.replace(":id", id.toString()));
      if (!res.ok) throw new Error("Failed to fetch organization");
      return api.organizations.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertOrganization) => {
      const res = await fetch(api.organizations.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create organization");
      return api.organizations.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.organizations.list.path] });
    },
  });
}
