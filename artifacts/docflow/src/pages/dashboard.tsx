import { useQuery } from "@tanstack/react-query";
import { api, type DashboardSummary } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Files, Clock, CheckCircle2, XCircle, DollarSign, AlertTriangle, TrendingUp, Upload,
  Sparkles, Copy, BarChart3, Lightbulb, Zap, Users, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatZAR } from "@/lib/currency";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area,
} from "recharts";

const PIE_COLORS = ["#22d3ee", "#facc15", "#f87171"];
const BAR_COLORS = ["#22d3ee", "#38bdf8", "#818cf8", "#a78bfa", "#f472b6"];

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

const RISK_STYLES: Record<string, string> = {
  high: "bg-red-400/10 text-red-400 border-red-400/20",
  medium: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
  low: "bg-muted text-muted-foreground border-border",
};

const APPROVAL_STEP_STYLES: Record<string, string> = {
  approved: "bg-green-400 text-[hsl(220_45%_8%)]",
  rejected: "bg-red-400 text-[hsl(220_45%_8%)]",
  in_progress: "bg-cyan-400 text-[hsl(220_45%_8%)]",
  pending: "bg-muted text-muted-foreground",
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "hsl(220 40% 12%)",
  border: "1px solid hsl(220 30% 24%)",
  borderRadius: 8,
  fontSize: 12,
};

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

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Documents" value={data.totalDocuments} icon={Files} sub={`${data.documentsThisMonth} this month`} color="cyan" />
        <StatCard title="Pending Approval" value={data.pendingApproval} icon={Clock} color="yellow" sub={`${formatZAR(data.pendingAmount)} pending`} />
        <StatCard title="Approved" value={data.approved} icon={CheckCircle2} color="green" sub={`${formatZAR(data.totalAmount)} total`} />
        <StatCard title="Rejected" value={data.rejected} icon={XCircle} color="red" />
        <StatCard title="Total Spend" value={formatZAR(data.totalAmount)} icon={DollarSign} sub="Approved documents" color="cyan" />
        <StatCard title="Total VAT" value={formatZAR(data.totalVatAmount)} icon={DollarSign} color="yellow" sub="Collected VAT" />
        <StatCard title="Active Vendors" value={data.activeVendors} icon={Users} sub="Unique vendors" color="cyan" />
        <StatCard title="Duplicates" value={data.duplicatesDetected} icon={AlertTriangle} color={data.duplicatesDetected > 0 ? "yellow" : "default"} sub="Detected" />
      </div>

      {/* Recent uploads + approval workflow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Recent Uploads</CardTitle>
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
                        {doc.amount != null && <span className="text-sm font-semibold text-foreground">{formatZAR(doc.amount)}</span>}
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
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Approval Workflow</CardTitle>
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

            {data.activeApproval && (
              <div className="pt-3 border-t border-border/40 space-y-2">
                <p className="text-xs text-muted-foreground truncate">Active: <span className="text-foreground font-medium">{data.activeApproval.fileName}</span></p>
                <div className="flex items-center gap-1.5">
                  {data.activeApproval.steps.map((s) => (
                    <div key={s.step} className="flex-1 flex flex-col items-center gap-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${APPROVAL_STEP_STYLES[s.status]}`}>
                        {s.status === "approved" ? "✓" : s.status === "rejected" ? "✗" : s.step}
                      </div>
                      <span className="text-[9px] text-muted-foreground text-center leading-tight">{s.stepName}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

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

      {/* AI extraction + duplicate detection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />AI Data Extraction
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!data.latestExtraction ? (
              <p className="text-sm text-muted-foreground text-center py-8">No extractions yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Vendor</p>
                  <p className="font-medium mt-0.5">{data.latestExtraction.vendorName ?? "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Invoice #</p>
                  <p className="font-medium mt-0.5">{data.latestExtraction.invoiceNumber ?? "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Date</p>
                  <p className="font-medium mt-0.5">{data.latestExtraction.invoiceDate ?? "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Amount</p>
                  <p className="font-medium mt-0.5">{data.latestExtraction.amount != null ? formatZAR(data.latestExtraction.amount) : "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">VAT</p>
                  <p className="font-medium mt-0.5">{data.latestExtraction.vatAmount != null ? formatZAR(data.latestExtraction.vatAmount) : "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Currency</p>
                  <p className="font-medium mt-0.5">{data.latestExtraction.currency ?? "ZAR"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Document Type</p>
                  <p className="font-medium mt-0.5 capitalize">{data.latestExtraction.documentType.replace("_", " ")}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Confidence</p>
                  <p className="font-medium mt-0.5 text-cyan-400">{data.latestExtraction.confidenceScore != null ? `${Math.round(data.latestExtraction.confidenceScore * 100)}%` : "—"}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Copy className="w-3.5 h-3.5 text-orange-400" />Duplicate Detection
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.duplicatesList.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ShieldCheck className="w-10 h-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">No duplicates detected.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {data.duplicatesList.map((d) => (
                  <Link key={d.id} href={`/documents/${d.id}`}>
                    <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/30 hover:bg-muted/20 cursor-pointer transition-colors">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{d.fileName}</p>
                        <p className="text-xs text-muted-foreground">{d.vendorName ?? "Unknown"} {d.amount != null ? `· ${formatZAR(d.amount)}` : ""}</p>
                      </div>
                      <span className={`px-2 py-0.5 text-xs rounded-md border font-medium capitalize shrink-0 ml-2 ${RISK_STYLES[d.risk]}`}>{d.risk} risk</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Monthly Spending</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlySpending}>
                <defs>
                  <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 22%)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => formatZAR(v)} />
                <Area type="monotone" dataKey="value" stroke="#22d3ee" strokeWidth={2} fill="url(#spendGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">VAT Collected Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.vatCollectedTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 22%)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => formatZAR(v)} />
                <Line type="monotone" dataKey="value" stroke="#facc15" strokeWidth={2} dot={{ r: 3, fill: "#facc15" }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Approval Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.approvalStatusDistribution} dataKey="value" nameKey="label" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {data.approvalStatusDistribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Top Vendors by Spend</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topVendorsBySpend} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 22%)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={110} tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v: number) => formatZAR(v)} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {data.topVendorsBySpend.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border/50 lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Invoice Upload Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.invoiceUploadTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 20% 22%)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(220 10% 60%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="value" fill="#22d3ee" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Reports overview + AI insights + quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-3.5 h-3.5 text-cyan-400" />Reports Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total spend</span>
              <span className="font-semibold">{formatZAR(data.totalAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total VAT</span>
              <span className="font-semibold">{formatZAR(data.totalVatAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Active vendors</span>
              <span className="font-semibold">{data.activeVendors}</span>
            </div>
            <div className="pt-2">
              <Link href="/reports">
                <Button variant="outline" size="sm" className="w-full border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10 text-xs">
                  View Full Reports
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Lightbulb className="w-3.5 h-3.5 text-cyan-400" />AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {data.duplicatesDetected > 0
                ? `${data.duplicatesDetected} potential duplicate(s) detected. Review before approving to avoid double payments.`
                : "No anomalies detected across your recent uploads."}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {data.pendingApproval > 0
                ? `${data.pendingApproval} document(s) awaiting approval action.`
                : "Approval queue is clear."}
            </p>
            <div className="pt-1">
              <Link href="/insights">
                <Button variant="outline" size="sm" className="w-full border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10 text-xs">
                  View Full Insights
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/documents/upload">
              <Button variant="outline" size="sm" className="w-full justify-start border-border/50 text-sm">
                <Upload className="w-3.5 h-3.5 mr-2 text-cyan-400" />Upload Document
              </Button>
            </Link>
            <Link href="/approvals">
              <Button variant="outline" size="sm" className="w-full justify-start border-border/50 text-sm">
                <CheckCircle2 className="w-3.5 h-3.5 mr-2 text-cyan-400" />Review Approvals
              </Button>
            </Link>
            <Link href="/reports">
              <Button variant="outline" size="sm" className="w-full justify-start border-border/50 text-sm">
                <TrendingUp className="w-3.5 h-3.5 mr-2 text-cyan-400" />Generate Report
              </Button>
            </Link>
            <Link href="/documents">
              <Button variant="outline" size="sm" className="w-full justify-start border-border/50 text-sm">
                <Files className="w-3.5 h-3.5 mr-2 text-cyan-400" />All Documents
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
