import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Layout from "@/components/layout";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import DocumentList from "@/pages/documents/list";
import DocumentUpload from "@/pages/documents/upload";
import DocumentDetail from "@/pages/documents/detail";
import Approvals from "@/pages/approvals";
import Reports from "@/pages/reports";
import Insights from "@/pages/insights";
import AdminUsers from "@/pages/admin/users";
import Settings from "@/pages/settings";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const clerkAppearance = {
  cssLayerName: "clerk",
  variables: {
    colorPrimary: "hsl(186 100% 48%)",
    colorBackground: "hsl(220 40% 12%)",
    colorInputBackground: "hsl(220 35% 14%)",
    colorInputText: "hsl(210 40% 96%)",
    colorNeutral: "hsl(220 30% 18%)",
    colorText: "hsl(210 40% 96%)",
    colorTextSecondary: "hsl(215 20% 58%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.625rem",
  },
  elements: {
    card: "bg-[hsl(220_40%_12%)] border border-[hsl(220_30%_18%)] shadow-2xl",
    headerTitle: "text-white font-bold",
    headerSubtitle: "text-[hsl(215_20%_58%)]",
    formButtonPrimary:
      "bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold",
    footerActionLink: "text-cyan-400 hover:text-cyan-300",
    identityPreviewText: "text-white",
    formFieldLabel: "text-[hsl(215_20%_58%)]",
    formFieldInput:
      "bg-[hsl(220_35%_14%)] border-[hsl(220_30%_18%)] text-white focus:border-cyan-400",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-2xl text-[hsl(220_45%_8%)] shadow-lg shadow-cyan-500/30">
            DF
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold">DocFlow <span className="text-cyan-400">AI</span></h1>
            <p className="text-muted-foreground text-sm">Intelligent invoice management</p>
          </div>
        </div>
        <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
      </div>
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-2xl text-[hsl(220_45%_8%)] shadow-lg shadow-cyan-500/30">
            DF
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold">DocFlow <span className="text-cyan-400">AI</span></h1>
            <p className="text-muted-foreground text-sm">Intelligent invoice management</p>
          </div>
        </div>
        <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      </div>
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />

            <Route path="/dashboard">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><Dashboard /></Layout>
              </Show>
            </Route>

            <Route path="/documents">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><DocumentList /></Layout>
              </Show>
            </Route>

            <Route path="/documents/upload">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><DocumentUpload /></Layout>
              </Show>
            </Route>

            <Route path="/documents/:id">
              {(params) => (
                <Show when="signed-in" fallback={<Redirect to="/" />}>
                  <Layout><DocumentDetail id={params.id} /></Layout>
                </Show>
              )}
            </Route>

            <Route path="/approvals">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><Approvals /></Layout>
              </Show>
            </Route>

            <Route path="/reports">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><Reports /></Layout>
              </Show>
            </Route>

            <Route path="/insights">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><Insights /></Layout>
              </Show>
            </Route>

            <Route path="/admin/users">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><AdminUsers /></Layout>
              </Show>
            </Route>

            <Route path="/settings">
              <Show when="signed-in" fallback={<Redirect to="/" />}>
                <Layout><Settings /></Layout>
              </Show>
            </Route>

            <Route component={NotFound} />
          </Switch>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
      <Toaster />
    </WouterRouter>
  );
}

export default App;
