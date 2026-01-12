import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useContacts, useCreateContact } from "@/hooks/use-contacts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, UserPlus, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Contacts() {
  const { data: contacts, isLoading } = useContacts();
  const createContact = useCreateContact();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: "CUSTOMER",
    country: "",
    state: "",
    gstin: "",
    address: "",
    isSez: false
  });

  const handleSubmit = async () => {
    try {
      await createContact.mutateAsync(formData);
      setOpen(false);
      setFormData({ name: "", type: "CUSTOMER", country: "", state: "", gstin: "", address: "", isSez: false });
      toast({ title: "Contact added" });
    } catch {
      toast({ title: "Failed", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Contacts</h2>
          <p className="text-muted-foreground mt-1">Customers and Vendors directory.</p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25">
              <UserPlus className="w-4 h-4 mr-2" /> Add Contact
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Contact</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="John Doe Inc." />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Type</label>
                  <Select value={formData.type} onValueChange={v => setFormData({...formData, type: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CUSTOMER">Customer</SelectItem>
                      <SelectItem value="VENDOR">Vendor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Country</label>
                  <Input value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} placeholder="IN" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">State</label>
                  <Input value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} placeholder="MH" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tax ID / GSTIN</label>
                <Input value={formData.gstin} onChange={e => setFormData({...formData, gstin: e.target.value})} placeholder="27ABCDE1234F1Z5" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Address</label>
                <Input value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="Street Address" />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createContact.isPending}>
                {createContact.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card rounded-xl shadow-lg shadow-black/5 border border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Tax ID</TableHead>
              <TableHead>Address</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : contacts?.map((contact) => (
              <TableRow key={contact.id} className="hover:bg-muted/30">
                <TableCell className="font-medium">{contact.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className={contact.type === 'VENDOR' ? 'bg-orange-100 text-orange-800' : 'bg-blue-100 text-blue-800'}>
                    {contact.type}
                  </Badge>
                </TableCell>
                <TableCell className="flex items-center gap-2">
                  <MapPin className="w-3 h-3 text-muted-foreground" />
                  {contact.state}, {contact.country}
                </TableCell>
                <TableCell className="font-mono text-xs">{contact.gstin || "N/A"}</TableCell>
                <TableCell className="text-muted-foreground text-sm truncate max-w-[200px]">{contact.address}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}
