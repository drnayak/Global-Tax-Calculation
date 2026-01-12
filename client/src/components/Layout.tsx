import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  Package, 
  Calculator, 
  FileText, 
  BookOpen,
  Settings,
  Scale
} from "lucide-react";
import { clsx } from "clsx";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/journals", label: "Journals", icon: BookOpen },
  { type: "divider", label: "Masters" },
  { href: "/organizations", label: "Organizations", icon: Building2 },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/products", label: "Products", icon: Package },
  { href: "/gl-accounts", label: "GL Accounts", icon: Calculator },
  { href: "/tax-rules", label: "Tax Rules", icon: Scale },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-card border-r border-border/60 shadow-xl shadow-black/5 z-20 flex flex-col">
        <div className="p-6 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              GlobalTax
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-2 font-medium">Multi-Country ERP Taxation</p>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
          {navItems.map((item, idx) => {
            if (item.type === "divider") {
              return (
                <div key={idx} className="px-3 py-3 mt-4 text-xs font-semibold text-muted-foreground/70 uppercase tracking-wider">
                  {item.label}
                </div>
              );
            }
            
            const Icon = item.icon!;
            const isActive = location === item.href;

            return (
              <Link key={item.href} href={item.href}>
                <div className={clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer group",
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}>
                  <Icon className={clsx("w-4 h-4", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/40">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
              <Settings className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Admin User</p>
              <p className="text-xs text-muted-foreground">Settings</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto animate-in-fade">
          {children}
        </div>
      </main>
    </div>
  );
}
