import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useTaxRules, useCreateTaxRule, useGlAccounts } from "@/hooks/use-accounting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TaxRules() {
  const { data: rules, isLoading } = useTaxRules();
  const { data: accounts } = useGlAccounts();
  const createRule = useCreateTaxRule();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    country: "",
    state: "",
    ruleType: "INTRA_STATE",
    taxName: "",
    rate: 0,
    glAccountId: 0,
    isProductCategorySpecific: false,
    applicableCategories: ["NON-GROCERY"]
  });

  const handleSubmit = async () => {
    try {
      await createRule.mutateAsync(formData);
      setOpen(false);
      setFormData({ 
        country: "", 
        state: "", 
        ruleType: "INTRA_STATE", 
        taxName: "", 
        rate: 0, 
        glAccountId: 0,
        isProductCategorySpecific: false,
        applicableCategories: ["NON-GROCERY"]
      });
      toast({ title: "Tax Rule created" });
    } catch {
      toast({ title: "Failed", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Tax Rules</h2>
          <p className="text-muted-foreground mt-1">Configure tax logic per region.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
              <Plus className="w-4 h-4 mr-2" /> New Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Configure Tax Rule</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Country</label>
                  <Input value={formData.country} onChange={e => setFormData({...formData, country: e.target.value.toUpperCase()})} placeholder="US / CA / IN" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">State (Optional)</label>
                  <Input value={formData.state} onChange={e => setFormData({...formData, state: e.target.value.toUpperCase()})} placeholder="NY / ON / OD" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Application Rule</label>
                <Select value={formData.ruleType} onValueChange={v => setFormData({...formData, ruleType: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INTRA_STATE">Intra-State (Same State)</SelectItem>
                    <SelectItem value="INTER_STATE">Inter-State (Different State)</SelectItem>
                    <SelectItem value="ALWAYS">Always Apply</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tax Name</label>
                  <Input value={formData.taxName} onChange={e => setFormData({...formData, taxName: e.target.value})} placeholder="Sales Tax / GST / HST" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Rate %</label>
                  <Input type="number" value={formData.rate} onChange={e => setFormData({...formData, rate: parseFloat(e.target.value)})} placeholder="8.0" />
                </div>
              </div>
              
              <div className="flex items-center space-x-2 p-2 border rounded-md">
                <Checkbox 
                  id="category-specific" 
                  checked={formData.isProductCategorySpecific}
                  onCheckedChange={(checked) => setFormData({...formData, isProductCategorySpecific: !!checked})}
                />
                <label htmlFor="category-specific" className="text-sm font-medium leading-none cursor-pointer">
                  Product Category Specific
                </label>
              </div>

              {formData.isProductCategorySpecific && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Applicable Categories</label>
                  <div className="flex gap-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="cat-grocery" 
                        checked={formData.applicableCategories.includes("GROCERY")}
                        onCheckedChange={(checked) => {
                          const cats = checked 
                            ? [...formData.applicableCategories, "GROCERY"]
                            : formData.applicableCategories.filter(c => c !== "GROCERY");
                          setFormData({...formData, applicableCategories: cats});
                        }}
                      />
                      <label htmlFor="cat-grocery" className="text-sm cursor-pointer">Grocery</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="cat-non-grocery" 
                        checked={formData.applicableCategories.includes("NON-GROCERY")}
                        onCheckedChange={(checked) => {
                          const cats = checked 
                            ? [...formData.applicableCategories, "NON-GROCERY"]
                            : formData.applicableCategories.filter(c => c !== "NON-GROCERY");
                          setFormData({...formData, applicableCategories: cats});
                        }}
                      />
                      <label htmlFor="cat-non-grocery" className="text-sm cursor-pointer">Non-Grocery</label>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium">Posting GL Account</label>
                <Select 
                  value={formData.glAccountId ? String(formData.glAccountId) : ""} 
                  onValueChange={v => setFormData({...formData, glAccountId: parseInt(v)})}
                >
                  <SelectTrigger><SelectValue placeholder="Select GL Account" /></SelectTrigger>
                  <SelectContent>
                    {accounts?.map(acc => (
                      <SelectItem key={acc.id} value={String(acc.id)}>{acc.code} - {acc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createRule.isPending}>
                {createRule.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card rounded-xl shadow-lg shadow-black/5 border border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Region</TableHead>
              <TableHead>Condition</TableHead>
              <TableHead>Tax Component</TableHead>
              <TableHead>Categories</TableHead>
              <TableHead className="text-right">Rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" /></TableCell>
              </TableRow>
            ) : rules?.map((rule) => (
              <TableRow key={rule.id} className="hover:bg-muted/30">
                <TableCell className="font-medium">
                  {rule.country} {rule.state && `(${rule.state})`}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{rule.ruleType}</TableCell>
                <TableCell>{rule.taxName}</TableCell>
                <TableCell className="text-xs">
                  {rule.isProductCategorySpecific 
                    ? (rule.applicableCategories as string[]).join(", ")
                    : "ALL"}
                </TableCell>
                <TableCell className="text-right font-mono text-primary font-bold">{rule.rate}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}
