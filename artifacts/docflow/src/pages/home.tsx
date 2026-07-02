import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, Zap, BarChart3, CheckCircle2 } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Nav */}
      <header className="px-6 lg:px-12 h-16 flex items-center justify-between border-b border-border/30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-sm text-[hsl(220_45%_8%)] shadow-md shadow-cyan-500/30">
            DF
          </div>
          <span className="text-lg font-bold">DocFlow <span className="text-cyan-400">AI</span></span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sign-in">
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">Sign In</Button>
          </Link>
          <Link href="/sign-up">
            <Button className="bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold shadow-lg shadow-cyan-500/20">
              Get Started
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 text-center py-20">
        <div className="max-w-3xl space-y-6">
          {/* Logo mark */}
          <div className="flex justify-center mb-8">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-3xl text-[hsl(220_45%_8%)] shadow-xl shadow-cyan-500/30">
              DF
            </div>
          </div>

          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
            DocFlow <span className="text-cyan-400">AI</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-xl mx-auto">
            Intelligent invoice management with AI-powered extraction, multi-step approvals, and real-time insights.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/sign-up">
              <Button size="lg" className="h-12 px-8 bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold shadow-lg shadow-cyan-500/25">
                Start for free <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button variant="outline" size="lg" className="h-12 px-8 border-border/60 text-muted-foreground hover:text-foreground hover:border-cyan-400/40">
                Sign in to dashboard
              </Button>
            </Link>
          </div>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl w-full mt-20">
          {[
            {
              icon: Zap,
              title: "AI Data Extraction",
              description: "Automatically extract vendor, amount, VAT, and invoice details from uploaded documents.",
            },
            {
              icon: ShieldCheck,
              title: "Approval Workflows",
              description: "3-step approval pipeline: Reviewer → Manager → Finance. Full audit trail included.",
            },
            {
              icon: BarChart3,
              title: "Spend Analytics",
              description: "Track spend by vendor, month, and status. Export reports to CSV instantly.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-xl border border-border/40 bg-card/50 p-6 text-left space-y-3 hover:border-cyan-400/30 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>

        {/* Trust line */}
        <div className="mt-16 flex items-center gap-6 text-sm text-muted-foreground">
          {["Duplicate detection", "Role-based access", "PDF & image support", "CSV export"].map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
              {t}
            </span>
          ))}
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border/30">
        &copy; {new Date().getFullYear()} DocFlow AI. All rights reserved.
      </footer>
    </div>
  );
}
