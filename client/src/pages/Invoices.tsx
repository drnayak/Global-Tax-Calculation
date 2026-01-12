import { Layout } from "@/components/Layout";
import { useInvoices } from "@/hooks/use-invoices";
import { CreateInvoiceDialog } from "@/components/CreateInvoiceDialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

export default function Invoices() {
  const { data: invoices, isLoading } = useInvoices();

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Invoices</h2>
          <p className="text-muted-foreground mt-1">Manage sales and purchase transactions.</p>
        </div>
        <CreateInvoiceDialog />
      </div>

      <div className="bg-card rounded-xl shadow-lg shadow-black/5 border border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[120px]">Invoice #</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
              <TableHead className="text-right">Tax</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  <div className="flex justify-center items-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                </TableCell>
              </TableRow>
            ) : invoices?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No invoices found. Create one to get started.
                </TableCell>
              </TableRow>
            ) : (
              invoices?.map((invoice) => (
                <TableRow key={invoice.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-medium text-primary">{invoice.invoiceNumber}</TableCell>
                  <TableCell>{invoice.date}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      invoice.type === 'SALES' 
                        ? "bg-blue-50 text-blue-700 border-blue-200" 
                        : "bg-orange-50 text-orange-700 border-orange-200"
                    }>
                      {invoice.type}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={
                      invoice.status === 'POSTED' 
                        ? "bg-emerald-500 hover:bg-emerald-600" 
                        : "bg-slate-500 hover:bg-slate-600"
                    }>
                      {invoice.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-muted-foreground">{invoice.subtotal}</TableCell>
                  <TableCell className="text-right font-mono text-destructive">{invoice.taxTotal}</TableCell>
                  <TableCell className="text-right font-mono font-bold">{invoice.grandTotal}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}
