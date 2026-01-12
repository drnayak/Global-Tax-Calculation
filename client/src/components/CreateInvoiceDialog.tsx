import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrganizations, useContacts, useProducts } from "@/hooks/use-masters";
import { useCreateInvoice } from "@/hooks/use-invoices";
import { Plus, Trash2, Loader2, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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

  const totals = useMemo(() => {
    let itemTotal = 0;
    items.forEach(item => {
      itemTotal += (item.unitPrice * item.quantity) - item.discountAmount;
    });
    
    const freight = formData.freightAmount || 0;
    const subtotal = itemTotal + freight;
    
    return {
      itemTotal,
      freight,
      subtotal
    };
  }, [items, formData.freightAmount]);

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
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New {formData.type} Invoice</DialogTitle>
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

          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="w-[300px]">Product</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit Price</TableHead>
                  <TableHead>Disc</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={index} className="group">
                    <TableCell>
                      <Select 
                        value={item.productId} 
                        onValueChange={v => handleProductChange(index, v)}
                      >
                        <SelectTrigger className="h-8"><SelectValue placeholder="Select Product" /></SelectTrigger>
                        <SelectContent>
                          {products?.map(p => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.name} <span className="text-[10px] text-muted-foreground ml-2">({p.category})</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        className="h-8 w-20 font-mono"
                        value={item.quantity} 
                        onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)} 
                      />
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        className="h-8 w-24 font-mono"
                        value={item.unitPrice} 
                        onChange={e => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)} 
                      />
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        className="h-8 w-20 font-mono"
                        value={item.discountAmount} 
                        onChange={e => handleItemChange(index, 'discountAmount', parseFloat(e.target.value) || 0)} 
                      />
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {((item.unitPrice * item.quantity) - item.discountAmount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeItem(index)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="p-3 bg-muted/10 border-t">
              <Button variant="outline" size="sm" onClick={addItem} className="h-8">
                <Plus className="w-3 h-3 mr-2" /> Add Line Item
              </Button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
            <div className="w-full md:w-1/3 p-4 bg-muted/20 rounded-lg space-y-4">
               <div className="space-y-2">
                 <div className="flex items-center gap-2">
                   <label className="text-xs font-semibold uppercase text-muted-foreground">Freight / Other Charges</label>
                 </div>
                 <Input 
                  type="number" 
                  className="font-mono h-9"
                  value={formData.freightAmount} 
                  onChange={e => setFormData({...formData, freightAmount: parseFloat(e.target.value) || 0})} 
                 />
               </div>
            </div>

            <div className="w-full md:w-1/2 space-y-3 bg-card p-6 border rounded-xl shadow-sm">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Item Total:</span>
                <span className="font-mono font-medium">${totals.itemTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Freight:</span>
                <span className="font-mono font-medium">${totals.freight.toFixed(2)}</span>
              </div>
              <div className="h-px bg-border my-2" />
              <div className="flex justify-between items-center text-sm font-semibold">
                <span>Subtotal:</span>
                <span className="font-mono">${totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="space-y-1 mt-4 p-3 bg-muted/30 rounded-lg">
                <p className="text-[10px] uppercase font-bold text-muted-foreground mb-2">Taxes (Breakdown in Invoice View)</p>
                <p className="text-xs text-muted-foreground italic">Line-item tax rates & summary are calculated upon posting.</p>
              </div>
              <div className="h-px bg-border my-2" />
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold">Total:</span>
                <span className="text-xl font-bold font-mono text-primary">${totals.subtotal.toFixed(2)}*</span>
              </div>
              <p className="text-[10px] text-right text-muted-foreground">* Taxes added automatically based on region & category</p>
            </div>
          </div>
        </div>
        
        <DialogFooter className="border-t pt-4">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={createInvoice.isPending} className="px-8">
            {createInvoice.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Post Invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
