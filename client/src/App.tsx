import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import Login from "@/pages/login";
import Admin from "@/pages/admin";
import DigitalBoard from "@/pages/digital-board";
import MobileMenu from "@/pages/mobile-menu";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {/* Public routes */}
      <Route path="/digital-board" component={DigitalBoard} />
      <Route path="/mobile-menu" component={MobileMenu} />
      
      {/* Protected/conditional routes */}
      {isLoading ? (
        <Route>
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-white">Loading...</div>
          </div>
        </Route>
      ) : !isAuthenticated ? (
        <Route component={Login} />
      ) : (
        <Route path="/" component={Admin} />
      )}
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="dark">
          <Toaster />
          <div className="app-container">
            <Router />
          </div>
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
