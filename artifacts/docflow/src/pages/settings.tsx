import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Settings as SettingsIcon, User, Shield, Zap, Info } from "lucide-react";
import { useUser } from "@clerk/react";

interface Me {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string | null;
}

const ROLE_BADGES: Record<string, string> = {
  admin: "bg-red-500/20 text-red-400 border-red-500/30",
  approver: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  viewer: "bg-muted text-muted-foreground border-border",
};

export default function Settings() {
  const { user: clerkUser } = useUser();
  const { data: me } = useQuery<Me>({
    queryKey: ["users/me"],
    queryFn: () => api.get("/users/me"),
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Your account and system configuration</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><User className="w-4 h-4" />Account</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center text-lg font-bold">
              {clerkUser?.firstName?.charAt(0) || clerkUser?.emailAddresses[0]?.emailAddress?.charAt(0) || "U"}
            </div>
            <div>
              <p className="font-semibold text-lg">{clerkUser?.fullName || me?.name}</p>
              <p className="text-muted-foreground text-sm">{clerkUser?.primaryEmailAddress?.emailAddress || me?.email}</p>
            </div>
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Role</p>
              <span className={`px-3 py-1 text-xs rounded-full border font-medium capitalize ${ROLE_BADGES[me?.role ?? "viewer"] ?? "bg-muted"}`}>
                {me?.role ?? "viewer"}
              </span>
            </div>
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Member since</p>
              <p className="font-medium">{me?.createdAt ? new Date(me.createdAt).toLocaleDateString() : "—"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Shield className="w-4 h-4" />Security</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Authentication</p>
              <p className="text-muted-foreground text-xs">Powered by Clerk with SSO support</p>
            </div>
            <Badge variant="outline" className="text-green-400 border-green-500/30 bg-green-500/10">Active</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Session management</p>
              <p className="text-muted-foreground text-xs">Sessions expire automatically</p>
            </div>
            <Badge variant="outline" className="text-green-400 border-green-500/30 bg-green-500/10">Enabled</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Zap className="w-4 h-4" />AI Configuration</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">OpenAI API Key</p>
              <p className="text-muted-foreground text-xs">Required for AI extraction and insights</p>
            </div>
            <Badge variant="outline" className="text-muted-foreground">Optional</Badge>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 text-muted-foreground">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="text-xs">
              Set <code className="bg-muted px-1 py-0.5 rounded">OPENAI_API_KEY</code> as a Replit secret to enable AI-powered extraction and insights.
              Without it, the system uses simulated extraction and rule-based insights.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><SettingsIcon className="w-4 h-4" />Approval Workflow</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {[
            { step: 1, name: "Reviewer", description: "Initial document review and validation" },
            { step: 2, name: "Manager", description: "Department manager approval" },
            { step: 3, name: "Finance/Admin", description: "Final finance or admin sign-off" },
          ].map(s => (
            <div key={s.step} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
              <div className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                {s.step}
              </div>
              <div>
                <p className="font-medium">{s.name}</p>
                <p className="text-muted-foreground text-xs">{s.description}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
