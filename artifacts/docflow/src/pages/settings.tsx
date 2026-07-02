import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Settings as SettingsIcon, User, Shield, Zap, Info, CheckCircle2 } from "lucide-react";
import { useUser } from "@clerk/react";

interface Me { id: string; email: string; name: string; role: string; createdAt: string | null; }

const ROLE_STYLES: Record<string, string> = {
  admin: "bg-red-400/10 text-red-400 border-red-400/20",
  approver: "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
  viewer: "bg-muted text-muted-foreground border-border/50",
};

export default function Settings() {
  const { user: clerkUser } = useUser();
  const { data: me } = useQuery<Me>({ queryKey: ["users/me"], queryFn: () => api.get("/users/me") });

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Account and system configuration</p>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-cyan-400" />Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-xl font-bold text-cyan-400">
              {clerkUser?.firstName?.charAt(0) || clerkUser?.emailAddresses[0]?.emailAddress?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <p className="font-semibold">{clerkUser?.fullName || me?.name}</p>
              <p className="text-muted-foreground text-sm">{clerkUser?.primaryEmailAddress?.emailAddress || me?.email}</p>
            </div>
          </div>
          <Separator className="bg-border/40" />
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1.5">Role</p>
              <span className={`px-2.5 py-1 text-xs rounded-md border font-medium capitalize ${ROLE_STYLES[me?.role ?? "viewer"]}`}>
                {me?.role ?? "viewer"}
              </span>
            </div>
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1.5">Member since</p>
              <p className="font-medium">{me?.createdAt ? new Date(me.createdAt).toLocaleDateString() : "—"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-3.5 h-3.5 text-cyan-400" />Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {[
            { label: "Authentication", desc: "Powered by Clerk with SSO support" },
            { label: "Session management", desc: "Sessions expire automatically" },
          ].map((item, i) => (
            <div key={i}>
              {i > 0 && <Separator className="bg-border/30 my-3" />}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{item.label}</p>
                  <p className="text-muted-foreground text-xs mt-0.5">{item.desc}</p>
                </div>
                <span className="flex items-center gap-1.5 text-xs text-green-400 bg-green-400/10 border border-green-400/20 px-2.5 py-1 rounded-md">
                  <CheckCircle2 className="w-3 h-3" />Active
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />AI Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-muted/30 border border-border/40 text-sm text-muted-foreground">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-cyan-400/70" />
            <p>Set <code className="bg-muted px-1.5 py-0.5 rounded text-cyan-400 text-xs">OPENAI_API_KEY</code> as a Replit secret to enable AI-powered extraction and insights. Without it, the system uses simulated extraction and rule-based insights.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <SettingsIcon className="w-3.5 h-3.5 text-cyan-400" />Approval Workflow
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { step: 1, name: "Reviewer", desc: "Initial document review and validation" },
              { step: 2, name: "Manager", desc: "Department manager approval" },
              { step: 3, name: "Finance/Admin", desc: "Final finance or admin sign-off" },
            ].map(s => (
              <div key={s.step} className="flex items-start gap-3 py-2.5 border-b border-border/30 last:border-0">
                <div className="w-5 h-5 rounded-full bg-cyan-400/20 border border-cyan-400/30 text-cyan-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{s.step}</div>
                <div>
                  <p className="font-medium text-sm">{s.name}</p>
                  <p className="text-muted-foreground text-xs">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
