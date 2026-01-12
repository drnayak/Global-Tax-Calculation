import { Layout } from "@/components/Layout";
import { useInvoices } from "@/hooks/use-invoices";
import { useJournals } from "@/hooks/use-accounting";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight, DollarSign, Wallet } from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export default function Dashboard() {
  const { data: invoices } = useInvoices();
  const { data: journals } = useJournals();

  const totalRevenue = invoices 
    ?.filter(i => i.type === 'SALES')
    .reduce((sum, i) => sum + parseFloat(i.grandTotal), 0) || 0;

  const totalExpenses = invoices
    ?.filter(i => i.type === 'PURCHASE')
    .reduce((sum, i) => sum + parseFloat(i.grandTotal), 0) || 0;

  const totalTaxLiability = invoices
    ?.filter(i => i.type === 'SALES')
    .reduce((sum, i) => sum + parseFloat(i.taxTotal), 0) || 0;

  const invoiceData = invoices?.slice(0, 5).map(i => ({
    name: i.invoiceNumber,
    total: parseFloat(i.grandTotal),
  })) || [];

  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Financial Overview</h2>
          <p className="text-muted-foreground mt-1">Real-time insight into global operations.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-lg shadow-black/5 border-primary/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-emerald-600">
                ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <ArrowUpRight className="h-3 w-3 mr-1 text-emerald-500" /> +20.1% from last month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg shadow-black/5 border-destructive/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
              <Wallet className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-destructive">
                ${totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center">
                <ArrowDownRight className="h-3 w-3 mr-1 text-emerald-500" /> -4% from last month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg shadow-black/5 border-amber-500/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tax Liability</CardTitle>
              <ScaleIcon className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono text-amber-600">
                ${totalTaxLiability.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Accumulated pending tax
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg shadow-black/5 bg-primary text-primary-foreground">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-primary-foreground/90">Net Profit</CardTitle>
              <DollarSign className="h-4 w-4 text-primary-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">
                ${(totalRevenue - totalExpenses).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-primary-foreground/70 mt-1">
                Before tax deduction
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-lg shadow-black/5">
            <CardHeader>
              <CardTitle>Recent Transaction Volume</CardTitle>
            </CardHeader>
            <CardContent className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={invoiceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} 
                  />
                  <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="shadow-lg shadow-black/5">
            <CardHeader>
              <CardTitle>Recent Journals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {journals?.slice(0, 5).map((journal) => (
                  <div key={journal.id} className="flex items-center justify-between border-b border-border/50 pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium text-sm">{journal.description || "General Journal Entry"}</p>
                      <p className="text-xs text-muted-foreground">{journal.date}</p>
                    </div>
                    <div className="text-sm font-mono text-muted-foreground">
                      JE-{journal.id.toString().padStart(4, '0')}
                    </div>
                  </div>
                ))}
                {(!journals || journals.length === 0) && (
                  <div className="text-center text-muted-foreground py-8">No journals found</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function ScaleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="M7 21h10" />
      <path d="M12 3v18" />
      <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
    </svg>
  );
}
