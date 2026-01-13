import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProducts } from "@/hooks/use-products";
import { useCreateInvoice } from "@/hooks/use-invoices";
import { useOrganizations } from "@/hooks/use-organizations";
import { useContacts } from "@/hooks/use-contacts";
import { useTaxRules } from "@/hooks/use-accounting";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type LineItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
};

export function CreateInvoiceDialog() {
  const { data: orgs } = useOrganizations();
  const { data: contacts } = useContacts();
  const { data: products } = useProducts();
  const { data: taxRules } = useTaxRules();
  const createInvoice = useCreateInvoice();
  const { toast } = useToast();
  
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: 'SALES' as 'SALES' | 'PURCHASE',
    organizationId: "",
    contactId: "",
    date: new Date().toISOString().split('T')[0],
    freightAmount: 0
  });

  const [items, setItems] = useState<LineItem[]>([
    { productId: "", quantity: 1, unitPrice: 0, discountAmount: 0 }
  ]);

  const addItem = () => {
    setItems([...items, { productId: "", quantity: 1, unitPrice: 0, discountAmount: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleProductChange = (index: number, productId: string) => {
    const product = products?.find(p => p.id === parseInt(productId));
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productId,
      unitPrice: product ? parseFloat(product.unitPrice) : 0
    };
    setItems(newItems);
  };

  const handleItemChange = (index: number, field: keyof LineItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const activeOrg = useMemo(() => orgs?.find(o => String(o.id) === formData.organizationId), [orgs, formData.organizationId]);
  const activeContact = useMemo(() => contacts?.find(c => String(c.id) === formData.contactId), [contacts, formData.contactId]);

  const calculatedLines = useMemo(() => {
    if (!activeOrg || !activeContact || !products || !taxRules) {
      return items.map(item => ({ 
        ...item, 
        taxRate: 0, 
        taxAmount: 0, 
        taxableValue: (item.unitPrice * item.quantity) - item.discountAmount,
        total: (item.unitPrice * item.quantity) - item.discountAmount, 
        taxDetails: [] 
      }));
    }

    const countryRules = taxRules.filter(r => r.country === activeOrg.country);

    return items.map(item => {
      const product = products.find(p => String(p.id) === item.productId);
      const taxableValue = (item.unitPrice * item.quantity) - item.discountAmount;
      
      if (!product) return { ...item, taxRate: 0, taxAmount: 0, taxableValue, total: taxableValue, taxDetails: [] };

      let applicableRules = [];
      if (activeOrg.country === 'IN') {
        const isIntraState = activeOrg.state === activeContact.state;
        applicableRules = countryRules.filter(r => 
          (isIntraState ? r.ruleType === 'INTRA_STATE' : r.ruleType === 'INTER_STATE') && 
          (r.state === null || r.state === activeOrg.state)
        );
      } else if (activeOrg.country === 'CA') {
        applicableRules = countryRules.filter(r => r.state === activeContact.state);
      } else {
        applicableRules = countryRules.filter(r => r.ruleType === 'ALWAYS' && (r.state === null || r.state === activeContact.state));
      }

      applicableRules = applicableRules.filter(r => {
        if (!r.isProductCategorySpecific) return true;
        const categories = (r.applicableCategories as string[]) || [];
        const prodCat = product.category || 'NON-GROCERY';
        return categories.some(cat => cat.toUpperCase() === prodCat.toUpperCase());
      });

      let lineTaxAmount = 0;
      let lineTaxRate = 0;
      const taxDetails = applicableRules.map(rule => {
        const rate = parseFloat(rule.rate);
        const amount = taxableValue * (rate / 100);
        lineTaxAmount += amount;
        lineTaxRate += rate;
        return { name: rule.taxName, rate, amount };
      });

      return {
        ...item,
        taxRate: lineTaxRate,
        taxAmount: lineTaxAmount,
        taxDetails,
        total: taxableValue + lineTaxAmount,
        taxableValue
      };
    });
  }, [items, activeOrg, activeContact, products, taxRules]);

  const totals = useMemo(() => {
    let taxableAmount = 0;
    let taxTotal = 0;
    const taxBreakdown: Record<string, number> = {};

    calculatedLines.forEach(line => {
      taxableAmount += line.taxableValue || 0;
      taxTotal += line.taxAmount;
      line.taxDetails.forEach(tax => {
        taxBreakdown[tax.name] = (taxBreakdown[tax.name] || 0) + tax.amount;
      });
    });
    
    const freight = formData.freightAmount || 0;
    // Freight tax simulation (matching server logic)
    let freightTax = 0;
    if (activeOrg && (activeOrg.country === 'CA' || activeOrg.country === 'IN')) {
       const gstRule = taxRules?.find(r => r.country === activeOrg.country && (r.taxName.includes('GST') || r.taxName.includes('HST')));
       if (gstRule) {
         freightTax = freight * (parseFloat(gstRule.rate) / 100);
         const name = `${gstRule.taxName} (Freight)`;
         taxBreakdown[name] = (taxBreakdown[name] || 0) + freightTax;
       }
    }

    const grandTotal = taxableAmount + taxTotal + freight + freightTax;
    
    return {
      taxableAmount,
      taxTotal: taxTotal + freightTax,
      freight,
      grandTotal,
      taxBreakdown
    };
  }, [calculatedLines, formData.freightAmount, activeOrg, taxRules]);

  const handleSubmit = async () => {
    if (!formData.organizationId || !formData.contactId || items.some(i => !i.productId)) {
      toast({ title: "Validation Error", description: "Please fill all required fields", variant: "destructive" });
      return;
    }
    
    try {
      await createInvoice.mutateAsync({
        ...formData,
        organizationId: parseInt(formData.organizationId),
        contactId: parseInt(formData.contactId),
        items: items.map(i => ({
          productId: parseInt(i.productId),
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discountAmount: i.discountAmount
        }))
      });
      toast({ title: "Invoice created successfully" });
      setOpen(false);
      setItems([{ productId: "", quantity: 1, unitPrice: 0, discountAmount: 0 }]);
      setFormData({
        type: 'SALES',
        organizationId: "",
        contactId: "",
        date: new Date().toISOString().split('T')[0],
        freightAmount: 0
      });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
          <Plus className="w-4 h-4 mr-2" /> New Invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create {formData.type} Invoice</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Type</label>
              <Select value={formData.type} onValueChange={(v: any) => setFormData({...formData, type: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SALES">Sales</SelectItem>
                  <SelectItem value="PURCHASE">Purchase</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Date</label>
              <Input type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">My Organization</label>
              <Select value={formData.organizationId} onValueChange={v => setFormData({...formData, organizationId: v})}>
                <SelectTrigger><SelectValue placeholder="Select Organization" /></SelectTrigger>
                <SelectContent>
                  {orgs?.map(o => <SelectItem key={o.id} value={String(o.id)}>{o.name} ({o.country})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-muted-foreground">Partner (Contact)</label>
              <Select value={formData.contactId} onValueChange={v => setFormData({...formData, contactId: v})}>
                <SelectTrigger><SelectValue placeholder="Select Contact" /></SelectTrigger>
                <SelectContent>
                  {contacts?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name} ({c.country})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden bg-card">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-[250px]">Product / Service</TableHead>
                  <TableHead className="w-[80px]">Qty</TableHead>
                  <TableHead className="w-[120px]">Rate</TableHead>
                  <TableHead className="w-[120px]">Taxable Value</TableHead>
                  <TableHead className="w-[80px]">Tax %</TableHead>
                  <TableHead className="w-[120px]">Tax Amount</TableHead>
                  <TableHead className="text-right w-[120px]">Total</TableHead>
                  <TableHead className="w-[40px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {calculatedLines.map((line, index) => (
                  <TableRow key={index} className="group">
                    <TableCell>
                      <Select 
                        value={line.productId} 
                        onValueChange={v => handleProductChange(index, v)}
                      >
                        <SelectTrigger className="h-8"><SelectValue placeholder="Select Product" /></SelectTrigger>
                        <SelectContent>
                          {products?.map(p => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name} <span className="text-[10px] text-muted-foreground ml-2">({p.hsnCode})</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        className="h-8 px-2 font-mono"
                        value={line.quantity} 
                        onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)} 
                      />
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        className="h-8 px-2 font-mono"
                        value={line.unitPrice} 
                        onChange={e => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)} 
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {line.taxableValue?.toFixed(2)}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {line.taxRate > 0 ? `${line.taxRate}%` : "0%"}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-destructive/80">
                      {line.taxAmount?.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {line.total?.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeItem(index)}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="p-3 bg-muted/10 border-t">
              <Button variant="outline" size="sm" onClick={addItem} className="h-8 text-xs">
                <Plus className="w-3 h-3 mr-2" /> Add Line
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="space-y-4">
              <div className="p-4 bg-muted/20 rounded-lg border space-y-3">
                 <label className="text-xs font-bold uppercase text-muted-foreground">Freight & Other Charges</label>
                 <Input 
                  type="number" 
                  className="font-mono h-9"
                  placeholder="0.00"
                  value={formData.freightAmount} 
                  onChange={e => setFormData({...formData, freightAmount: parseFloat(e.target.value) || 0})} 
                 />
                 <p className="text-[10px] text-muted-foreground">Taxes may apply to freight based on country rules (GST/HST).</p>
              </div>
              
              <div className="p-4 border rounded-lg bg-card">
                <h4 className="text-xs font-bold uppercase text-muted-foreground mb-4">Tax Breakdown</h4>
                <div className="space-y-2">
                  {Object.entries(totals.taxBreakdown).length > 0 ? (
                    Object.entries(totals.taxBreakdown).map(([name, amount]) => (
                      <div key={name} className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Add : {name}</span>
                        <span className="font-mono font-medium">{amount.toFixed(2)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No taxes applicable yet.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-primary/5 p-6 rounded-xl border-2 border-primary/10 space-y-4">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-sm font-medium text-muted-foreground uppercase">Taxable Amount</span>
                <span className="font-mono font-bold text-lg">{totals.taxableAmount.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Total Tax</span>
                <span className="font-mono font-medium">{totals.taxTotal.toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Freight Charges</span>
                <span className="font-mono font-medium">{totals.freight.toFixed(2)}</span>
              </div>

              <div className="pt-4 border-t-2 border-primary/20 flex justify-between items-end">
                <div>
                  <p className="text-[10px] font-bold uppercase text-primary mb-1">Total Amount After Tax</p>
                  <p className="text-3xl font-mono font-black text-primary">₹{totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <DialogFooter className="border-t pt-4">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={createInvoice.isPending} className="px-12 bg-primary hover:bg-primary/90">
            {createInvoice.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Post Document"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
