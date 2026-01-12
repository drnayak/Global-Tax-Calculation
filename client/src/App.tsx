import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/Dashboard";
import Invoices from "@/pages/Invoices";
import Journals from "@/pages/Journals";
import Organizations from "@/pages/Organizations";
import Contacts from "@/pages/Contacts";
import Products from "@/pages/Products";
import GlAccounts from "@/pages/GlAccounts";
import TaxRules from "@/pages/TaxRules";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      
      {/* Transactions */}
      <Route path="/invoices" component={Invoices} />
      <Route path="/journals" component={Journals} />
      
      {/* Masters */}
      <Route path="/organizations" component={Organizations} />
      <Route path="/contacts" component={Contacts} />
      <Route path="/products" component={Products} />
      <Route path="/gl-accounts" component={GlAccounts} />
      <Route path="/tax-rules" component={TaxRules} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
