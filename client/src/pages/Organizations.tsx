import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useOrganizations, useCreateOrganization } from "@/hooks/use-organizations";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Organizations() {
  const { data: orgs, isLoading } = useOrganizations();
  const createOrg = useCreateOrganization();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    country: "",
    state: "",
    gstin: "",
    isSez: false
  });

  const handleSubmit = async () => {
    try {
      await createOrg.mutateAsync(formData);
      setOpen(false);
      setFormData({ name: "", country: "", state: "", gstin: "", isSez: false });
      toast({ title: "Organization created" });
    } catch {
      toast({ title: "Failed", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Organizations</h2>
          <p className="text-muted-foreground mt-1">Your business entities and branches.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4 mr-2" /> Add Entity
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Organization</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Name</label>
                <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Acme Corp India" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Country</label>
                  <Select value={formData.country} onValueChange={v => setFormData({...formData, country: v})}>
                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="IN">India</SelectItem>
                      <SelectItem value="CA">Canada</SelectItem>
                      <SelectItem value="US">United States</SelectItem>
                      <SelectItem value="AE">UAE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">State Code</label>
                  <Input value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} placeholder="MH, ON, NY" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tax ID / GSTIN</label>
                <Input value={formData.gstin} onChange={e => setFormData({...formData, gstin: e.target.value})} placeholder="27ABCDE1234F1Z5" />
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox id="sez" checked={formData.isSez} onCheckedChange={(c) => setFormData({...formData, isSez: !!c})} />
                <label htmlFor="sez" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  Is SEZ (Special Economic Zone)?
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createOrg.isPending}>
                {createOrg.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full flex justify-center py-12"><Loader2 className="animate-spin text-primary" /></div>
        ) : (
          orgs?.map(org => (
            <div key={org.id} className="bg-card rounded-xl p-6 shadow-md border border-border hover:border-primary/50 transition-all duration-300 group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono font-medium text-muted-foreground bg-muted px-2 py-1 rounded">
                  {org.country}
                </span>
              </div>
              <h3 className="font-bold text-lg mb-1">{org.name}</h3>
              <p className="text-sm text-muted-foreground mb-4">{org.state}, {org.country}</p>
              
              <div className="pt-4 border-t border-border/50 text-xs text-muted-foreground grid grid-cols-2 gap-2">
                <div>
                  <span className="block font-medium text-foreground">Tax ID</span>
                  {org.gstin || "N/A"}
                </div>
                <div>
                  <span className="block font-medium text-foreground">Type</span>
                  {org.isSez ? "SEZ Unit" : "Regular"}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}
