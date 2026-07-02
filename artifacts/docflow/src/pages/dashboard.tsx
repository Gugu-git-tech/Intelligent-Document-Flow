import { useQuery } from "@tanstack/react-query";
import { api, type DashboardSummary } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Files, Clock, CheckCircle2, XCircle, DollarSign, AlertTriangle, TrendingUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

function StatCard({ title, value, icon: Icon, sub, variant = "default" }: {
  title: string; value: string | number; icon: React.ElementType; sub?: string;
  variant?: "default" | "warning" | "success" | "destructive";
}) {
  const colors = {
    default: "text-primary",
    warning: "text-yellow-500",
    success: "text-green-500",
    destructive: "text-destructive",
  };
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className={`p-2 rounded-lg bg-card ${colors[variant]}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const STATUS_COLORS: Record<string, string> = {
  approved: "bg-green-500/20 text-green-400 border-green-500/30",
  rejected: "bg-red-500/20 text-red-400 border-red-500/30",
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  in_review: "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2 py-0.5 text-xs rounded-full border font-medium capitalize ${STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"}`}>
      {status.replace("_", " ")}
    </span>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useQuery<DashboardSummary>({
    queryKey: ["dashboard"],
    queryFn: () => api.get("/dashboard/summary"),
    refetchInterval: 30000,
  });

  if (isLoading) return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
      </div>
    </div>
  );

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Overview of your document workflows</p>
        </div>
        <Link href="/documents/upload">
          <Button><Upload className="w-4 h-4 mr-2" />Upload Document</Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Documents" value={data.totalDocuments} icon={Files} sub={`${data.documentsThisMonth} this month`} />
        <StatCard title="Pending Approval" value={data.pendingApproval} icon={Clock} variant="warning" sub={`$${data.pendingAmount.toLocaleString()} pending`} />
        <StatCard title="Approved" value={data.approved} icon={CheckCircle2} variant="success" sub={`$${data.totalAmount.toLocaleString()} total`} />
        <StatCard title="Rejected" value={data.rejected} icon={XCircle} variant="destructive" />
        <StatCard title="Total Spend" value={`$${data.totalAmount.toLocaleString()}`} icon={DollarSign} sub="Approved documents" />
        <StatCard title="Duplicates" value={data.duplicatesDetected} icon={AlertTriangle} variant={data.duplicatesDetected > 0 ? "warning" : "default"} sub="Detected automatically" />
        <StatCard title="In Review" value={data.approvalBreakdown.reduce((a, b) => a + b.count, 0)} icon={TrendingUp} sub="Active in pipeline" />
        <StatCard title="Pending Amount" value={`$${data.pendingAmount.toLocaleString()}`} icon={DollarSign} variant="warning" sub="Awaiting approval" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Recent Documents</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentDocuments.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Files className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>No documents yet. Upload your first invoice to get started.</p>
                <Link href="/documents/upload">
                  <Button variant="outline" className="mt-4">Upload Document</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {data.recentDocuments.map((doc) => (
                  <Link key={doc.id} href={`/documents/${doc.id}`}>
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors border border-transparent hover:border-border/50">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary shrink-0">
                          <Files className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{doc.fileName}</p>
                          <p className="text-xs text-muted-foreground">{doc.vendorName ?? "Extracting..."} · {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-4">
                        {doc.isDuplicate && <span className="px-2 py-0.5 text-xs rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">Duplicate</span>}
                        <StatusBadge status={doc.workflowStatus} />
                        {doc.amount && <span className="text-sm font-medium">${doc.amount.toLocaleString()}</span>}
                      </div>
                    </div>
                  </Link>
                ))}
                <div className="pt-2 text-center">
                  <Link href="/documents">
                    <Button variant="ghost" size="sm" className="text-muted-foreground">View all documents →</Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Approval Pipeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.approvalBreakdown.map((step) => (
              <div key={step.step} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center shrink-0">{step.step}</div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{step.stepName}</span>
                    <span className="text-muted-foreground">{step.count}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${Math.min(100, (step.count / Math.max(1, data.pendingApproval)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="pt-2">
              <Link href="/approvals">
                <Button variant="outline" size="sm" className="w-full">Manage Approvals</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
