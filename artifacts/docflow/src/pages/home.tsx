import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, Zap, Database } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="px-6 lg:px-12 h-20 flex items-center justify-between border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center font-bold text-primary-foreground">DF</div>
          <span className="text-xl font-bold tracking-tight">DocFlow</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in">
            <Button variant="ghost" className="hidden sm:inline-flex">Sign In</Button>
          </Link>
          <Link href="/sign-up">
            <Button>Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 text-center py-24 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background">
        <div className="max-w-4xl space-y-8">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tighter leading-tight text-transparent bg-clip-text bg-gradient-to-br from-white to-gray-400">
            Precision financial document control.
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Enterprise-grade management for invoices and credit notes. Deeply organized, instantly searchable, AI-extracted, and workflow-ready.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/sign-up">
              <Button size="lg" className="h-14 px-8 text-base">
                Start building workflows <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg" className="h-14 px-8 text-base bg-card/50 backdrop-blur">
                Sign in to your dashboard
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl w-full mt-32 text-left">
          <div className="p-6 rounded-2xl border border-border/50 bg-card/20 backdrop-blur space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold">AI Data Extraction</h3>
            <p className="text-muted-foreground">Automatically pull vendor, amount, VAT, and dates from uploaded documents with high precision.</p>
          </div>
          <div className="p-6 rounded-2xl border border-border/50 bg-card/20 backdrop-blur space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold">Approval Pipelines</h3>
            <p className="text-muted-foreground">Multi-stage approval workflows for reviewers, managers, and finance admins built-in.</p>
          </div>
          <div className="p-6 rounded-2xl border border-border/50 bg-card/20 backdrop-blur space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-semibold">Deep Analytics</h3>
            <p className="text-muted-foreground">Gain insights into spend by vendor, VAT reports, and pipeline bottlenecks instantly.</p>
          </div>
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-muted-foreground border-t border-border/40 bg-card/30">
        &copy; {new Date().getFullYear()} DocFlow Enterprise. All rights reserved.
      </footer>
    </div>
  );
}
