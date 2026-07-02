import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface User { id: string; email: string; name: string; role: "admin" | "approver" | "viewer"; createdAt: string | null; }

const ROLE_STYLES: Record<string, string> = {
  admin: "bg-red-400/10 text-red-400 border-red-400/20",
  approver: "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
  viewer: "bg-muted text-muted-foreground border-border/50",
};

export default function AdminUsers() {
  const { data: users = [], isLoading } = useQuery<User[]>({ queryKey: ["users"], queryFn: () => api.get("/users") });
  const { data: me } = useQuery<User>({ queryKey: ["users/me"], queryFn: () => api.get("/users/me") });
  const { toast } = useToast();
  const qc = useQueryClient();

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) => api.patch(`/users/${userId}/role`, { role }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast({ title: "Role updated" }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const isAdmin = me?.role === "admin";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Manage roles for your team members</p>
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-3 p-4 rounded-xl border border-yellow-400/20 bg-yellow-400/5 text-yellow-400">
          <Shield className="w-4 h-4 shrink-0" />
          <p className="text-sm">You need admin role to manage users.</p>
        </div>
      )}

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-cyan-400" />Team Members
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-15" />
              <p className="text-sm">Users appear here after signing in for the first time.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {users.map(user => (
                <div key={user.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-sm font-bold text-cyan-400">
                      {user.name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                    {user.id === me?.id && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border/50">You</span>}
                  </div>
                  {isAdmin && user.id !== me?.id ? (
                    <Select value={user.role} onValueChange={(role) => roleMutation.mutate({ userId: user.id, role })}>
                      <SelectTrigger className="w-32 bg-input border-border/60 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="viewer">Viewer</SelectItem>
                        <SelectItem value="approver">Approver</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <span className={`px-2.5 py-1 text-xs rounded-md border font-medium capitalize ${ROLE_STYLES[user.role]}`}>{user.role}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/30 bg-card/20">
        <CardContent className="py-4 text-sm space-y-1.5">
          {[
            { role: "Admin", desc: "Full access — manage users and all documents", color: "text-red-400" },
            { role: "Approver", desc: "Approve and reject documents at all pipeline stages", color: "text-cyan-400" },
            { role: "Viewer", desc: "Read-only access to documents and reports", color: "text-muted-foreground" },
          ].map(r => (
            <p key={r.role}><span className={`font-semibold ${r.color}`}>{r.role}</span> <span className="text-muted-foreground">— {r.desc}</span></p>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
