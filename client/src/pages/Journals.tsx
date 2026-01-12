import { Layout } from "@/components/Layout";
import { useJournals } from "@/hooks/use-accounting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

export default function Journals() {
  const { data: journals, isLoading } = useJournals();

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Journal Entries</h2>
          <p className="text-muted-foreground mt-1">Automated financial postings from transactions.</p>
        </div>
      </div>

      <div className="bg-card rounded-xl shadow-lg shadow-black/5 border border-border overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-[100px]">ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Related Invoice</TableHead>
              <TableHead>Created At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  <div className="flex justify-center items-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                </TableCell>
              </TableRow>
            ) : journals?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  No journals posted yet.
                </TableCell>
              </TableRow>
            ) : (
              journals?.map((journal) => (
                <TableRow key={journal.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">JE-{journal.id.toString().padStart(4, '0')}</TableCell>
                  <TableCell>{journal.date}</TableCell>
                  <TableCell className="font-medium">{journal.description}</TableCell>
                  <TableCell className="text-primary hover:underline cursor-pointer">
                    {journal.invoiceId ? `#${journal.invoiceId}` : '-'}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">
                    {new Date(journal.createdAt!).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}
