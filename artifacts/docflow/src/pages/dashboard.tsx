import { useQuery } from "@tanstack/react-query";
import { api, type DashboardSummary } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Files, Clock, CheckCircle2, XCircle, DollarSign, AlertTriangle, TrendingUp, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

function StatCard({
  title, value, icon: Icon, sub, color = "cyan",
}: {
  title: string; value: string | number; icon: React.ElementType; sub?: string;
  color?: "cyan" | "yellow" | "green" | "red" | "default";
}) {
  const styles = {
    cyan: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
    yellow: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
    green: "text-green-400 bg-green-400/10 border-green-400/20",
    red: "text-red-400 bg-red-400/10 border-red-400/20",
    default: "text-muted-foreground bg-muted/40 border-border",
  };
  const iconStyle = styles[color];
  return (
    <Card className="border-border/50 bg-card">
      <CardContent className="pt-5 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className={`p-2 rounded-lg border shrink-0 ${iconStyle}`}>
            <Icon className="w-4 h-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const STATUS_STYLES: Record<string, string> = {
  approved: "bg-green-400/10 text-green-400 border-green-400/20",
  rejected: "bg-red-400/10 text-red-400 border-red-400/20",
  pending: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
  in_review: "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2 py-0.5 text-xs rounded-md border font-medium capitalize ${STATUS_STYLES[status] ?? "bg-muted text-muted-foreground border-border"}`}>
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
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
    </div>
  );
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Overview of your document workflows</p>
        </div>
        <Link href="/documents/upload">
          <Button className="bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold shadow-sm shadow-cyan-500/20">
            <Upload className="w-4 h-4 mr-2" />Upload
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Documents" value={data.totalDocuments} icon={Files} sub={`${data.documentsThisMonth} this month`} color="cyan" />
        <StatCard title="Pending Approval" value={data.pendingApproval} icon={Clock} color="yellow" sub={`$${data.pendingAmount.toLocaleString()} pending`} />
        <StatCard title="Approved" value={data.approved} icon={CheckCircle2} color="green" sub={`$${data.totalAmount.toLocaleString()} total`} />
        <StatCard title="Rejected" value={data.rejected} icon={XCircle} color="red" />
        <StatCard title="Total Spend" value={`$${data.totalAmount.toLocaleString()}`} icon={DollarSign} sub="Approved documents" color="cyan" />
        <StatCard title="Duplicates" value={data.duplicatesDetected} icon={AlertTriangle} color={data.duplicatesDetected > 0 ? "yellow" : "default"} sub="Detected" />
        <StatCard title="In Pipeline" value={data.approvalBreakdown.reduce((a, b) => a + b.count, 0)} icon={TrendingUp} sub="Across all steps" color="cyan" />
        <StatCard title="Pending Amount" value={`$${data.pendingAmount.toLocaleString()}`} icon={DollarSign} color="yellow" sub="Awaiting approval" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Recent Documents</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentDocuments.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Files className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm">No documents yet.</p>
                <Link href="/documents/upload">
                  <Button variant="outline" size="sm" className="mt-3 border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10">Upload Document</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-1">
                {data.recentDocuments.map((doc) => (
                  <Link key={doc.id} href={`/documents/${doc.id}`}>
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/30 cursor-pointer transition-colors group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 shrink-0">
                          <Files className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate group-hover:text-cyan-400 transition-colors">{doc.fileName}</p>
                          <p className="text-xs text-muted-foreground">{doc.vendorName ?? "Extracting..."} · {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        {doc.isDuplicate && (
                          <span className="px-1.5 py-0.5 text-xs rounded-md bg-orange-400/10 text-orange-400 border border-orange-400/20">Dupe</span>
                        )}
                        <StatusBadge status={doc.workflowStatus} />
                        {doc.amount && <span className="text-sm font-semibold text-foreground">${doc.amount.toLocaleString()}</span>}
                      </div>
                    </div>
                  </Link>
                ))}
                <div className="pt-2 text-center">
                  <Link href="/documents">
                    <Button variant="ghost" size="sm" className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-400/10 text-xs">
                      View all documents →
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Approval Pipeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.approvalBreakdown.map((step) => (
              <div key={step.step} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-cyan-400/20 border border-cyan-400/30 text-cyan-400 text-xs font-bold flex items-center justify-center shrink-0">
                  {step.step}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-sm">{step.stepName}</span>
                    <span className="text-muted-foreground text-xs">{step.count}</span>
                  </div>
                  <div className="h-1 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-cyan-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, (step.count / Math.max(1, data.pendingApproval)) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="pt-2">
              <Link href="/approvals">
                <Button variant="outline" size="sm" className="w-full border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10 text-xs">
                  Manage Approvals
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
