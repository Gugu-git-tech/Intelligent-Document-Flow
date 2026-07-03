import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
      <div className="max-w-2xl w-full text-center space-y-6">
        <div className="flex justify-center mb-4">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-3xl text-[hsl(220_45%_8%)] shadow-xl shadow-cyan-500/30">
            DF
          </div>
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
          DocFlow <span className="text-cyan-400">AI</span>
        </h1>
        <p className="text-xl text-muted-foreground">
          Intelligent invoice management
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
    </div>
  );
}
