import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { useCreateInvoice } from "@/hooks/use-invoices";
import { useOrganizations } from "@/hooks/use-organizations";
import { useContacts } from "@/hooks/use-contacts";
import { useProducts } from "@/hooks/use-products";
import { useToast } from "@/hooks/use-toast";

type LineItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
};

export function CreateInvoiceDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const createInvoice = useCreateInvoice();
  
  const { data: orgs } = useOrganizations();
  const { data: contacts } = useContacts();
  const { data: products } = useProducts();

  const [formData, setFormData] = useState({
    type: "SALES" as "SALES" | "PURCHASE",
    organizationId: "",
    contactId: "",
    date: new Date().toISOString().split('T')[0],
  });

  const [items, setItems] = useState<LineItem[]>([
    { productId: "", quantity: 1, unitPrice: 0, discountAmount: 0 }
  ]);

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

  const handleItemChange = (index: number, field: keyof LineItem, value: number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const addItem = () => {
    setItems([...items, { productId: "", quantity: 1, unitPrice: 0, discountAmount: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + (item.quantity * item.unitPrice) - item.discountAmount, 0);
  };

  const handleSubmit = async () => {
    try {
      if (!formData.organizationId || !formData.contactId) {
        toast({ title: "Validation Error", description: "Select Organization and Contact", variant: "destructive" });
        return;
      }

      await createInvoice.mutateAsync({
        type: formData.type,
        organizationId: parseInt(formData.organizationId),
        contactId: parseInt(formData.contactId),
        date: formData.date,
        items: items.map(item => ({
          productId: parseInt(item.productId),
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountAmount: item.discountAmount,
        }))
      });

      toast({ title: "Success", description: "Invoice created successfully" });
      setOpen(false);
      // Reset form
      setFormData({ ...formData, organizationId: "", contactId: "" });
      setItems([{ productId: "", quantity: 1, unitPrice: 0, discountAmount: 0 }]);
    } catch (error) {
      toast({ title: "Error", description: "Failed to create invoice", variant: "destructive" });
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
          <DialogTitle>Create New Invoice</DialogTitle>
        </DialogHeader>
        
        <div className="grid grid-cols-2 gap-6 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Type</label>
            <Select 
              value={formData.type} 
              onValueChange={(val: "SALES" | "PURCHASE") => setFormData({...formData, type: val})}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="SALES">Sales Invoice</SelectItem>
                <SelectItem value="PURCHASE">Purchase Order</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Date</label>
            <Input 
              type="date" 
              value={formData.date}
              onChange={(e) => setFormData({...formData, date: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Organization (Entity)</label>
            <Select 
              value={formData.organizationId} 
              onValueChange={(val) => setFormData({...formData, organizationId: val})}
            >
              <SelectTrigger><SelectValue placeholder="Select Organization" /></SelectTrigger>
              <SelectContent>
                {orgs?.map(org => (
                  <SelectItem key={org.id} value={String(org.id)}>{org.name} ({org.country})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Contact (Customer/Vendor)</label>
            <Select 
              value={formData.contactId} 
              onValueChange={(val) => setFormData({...formData, contactId: val})}
            >
              <SelectTrigger><SelectValue placeholder="Select Contact" /></SelectTrigger>
              <SelectContent>
                {contacts?.map(c => (
                  <SelectItem key={c.id} value={String(c.id)}>{c.name} ({c.type})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-4 border-t pt-4">
          <h3 className="font-semibold text-lg">Line Items</h3>
          
          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-3 text-xs font-medium text-muted-foreground uppercase tracking-wider px-2">
              <div className="col-span-4">Product</div>
              <div className="col-span-2">Quantity</div>
              <div className="col-span-2">Price</div>
              <div className="col-span-2">Discount</div>
              <div className="col-span-1 text-right">Total</div>
              <div className="col-span-1"></div>
            </div>

            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-3 items-center bg-secondary/30 p-2 rounded-lg border border-border/50">
                <div className="col-span-4">
                  <Select 
                    value={item.productId} 
                    onValueChange={(val) => handleProductChange(idx, val)}
                  >
                    <SelectTrigger className="h-9"><SelectValue placeholder="Select Item" /></SelectTrigger>
                    <SelectContent>
                      {products?.map(p => (
                        <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Input 
                    type="number" 
                    className="h-9 font-mono-nums" 
                    value={item.quantity} 
                    onChange={e => handleItemChange(idx, 'quantity', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-2">
                  <Input 
                    type="number" 
                    className="h-9 font-mono-nums" 
                    value={item.unitPrice} 
                    onChange={e => handleItemChange(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-2">
                  <Input 
                    type="number" 
                    className="h-9 font-mono-nums" 
                    value={item.discountAmount} 
                    onChange={e => handleItemChange(idx, 'discountAmount', parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="col-span-1 text-right font-mono text-sm font-medium">
                  {((item.quantity * item.unitPrice) - item.discountAmount).toFixed(2)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeItem(idx)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Button variant="outline" size="sm" onClick={addItem} className="w-full border-dashed border-2">
            <Plus className="w-4 h-4 mr-2" /> Add Item
          </Button>

          <div className="flex justify-end pt-4 border-t">
            <div className="text-right space-y-1">
              <p className="text-sm text-muted-foreground">Estimated Subtotal (Before Tax)</p>
              <p className="text-2xl font-mono font-bold">{calculateSubtotal().toFixed(2)}</p>
              <p className="text-xs text-muted-foreground italic">Taxes calculated upon generation</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit} 
            disabled={createInvoice.isPending}
            className="bg-primary hover:bg-primary/90"
          >
            {createInvoice.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Generate & Post Invoice
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
