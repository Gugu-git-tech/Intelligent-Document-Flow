import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center font-bold text-2xl text-[hsl(220_45%_8%)] mx-auto shadow-lg shadow-cyan-500/30">
          DF
        </div>
        <h1 className="text-5xl font-bold text-cyan-400">404</h1>
        <p className="text-muted-foreground">Page not found</p>
        <Link href="/">
          <Button className="bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold mt-2">
            <Home className="w-4 h-4 mr-2" />Go Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
