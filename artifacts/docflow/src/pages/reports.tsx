import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type SpendReport } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download, DollarSign, FileText, TrendingUp, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function BarRow({ label, value, max, color = "bg-cyan-400" }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-32 truncate text-muted-foreground text-xs shrink-0">{label}</span>
      <div className="flex-1 h-4 bg-muted/50 rounded-md overflow-hidden">
        <div className={`h-full ${color} rounded-md transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-20 text-right text-xs font-semibold shrink-0">${value.toLocaleString()}</span>
    </div>
  );
}

export default function Reports() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [vendor, setVendor] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const { toast } = useToast();

  const params = new URLSearchParams();
  if (dateFrom) params.set("dateFrom", dateFrom);
  if (dateTo) params.set("dateTo", dateTo);
  if (vendor) params.set("vendor", vendor);
  if (status !== "all") params.set("status", status);
  if (type !== "all") params.set("type", type);
  const qs = params.toString();

  const { data, isLoading } = useQuery<SpendReport>({
    queryKey: ["reports/spend", qs],
    queryFn: () => api.get(`/reports/spend?${qs}`),
  });

  const handleExport = async () => {
    try {
      const exportData = await api.get<{ headers: string[]; rows: Record<string, unknown>[] }>(`/reports/export?${qs}`);
      const csv = [
        exportData.headers.join(","),
        ...exportData.rows.map(row =>
          exportData.headers.map(h => { const v = row[h]; return typeof v === "string" && v.includes(",") ? `"${v}"` : v ?? ""; }).join(",")
        ),
      ].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "docflow-report.csv"; a.click();
      URL.revokeObjectURL(url);
      toast({ title: "CSV exported" });
    } catch { toast({ title: "Export failed", variant: "destructive" }); }
  };

  const maxVendor = data ? Math.max(...data.byVendor.map(v => v.totalAmount), 1) : 1;
  const maxMonth = data ? Math.max(...data.byMonth.map(v => v.totalAmount), 1) : 1;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Spend analytics and document breakdowns</p>
        </div>
        <Button variant="outline" onClick={handleExport} className="border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10">
          <Download className="w-4 h-4 mr-2" />Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="bg-input border-border/60 text-sm" />
        <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="bg-input border-border/60 text-sm" />
        <Input placeholder="Vendor" value={vendor} onChange={e => setVendor(e.target.value)} className="bg-input border-border/60 text-sm" />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="bg-input border-border/60 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="bg-input border-border/60 text-sm"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="invoice">Invoices</SelectItem>
            <SelectItem value="credit_note">Credit Notes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: DollarSign, label: "Total Spend", value: `$${data.totalAmount.toLocaleString()}`, color: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20" },
              { icon: TrendingUp, label: "Total VAT", value: `$${data.totalVat.toLocaleString()}`, color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20" },
              { icon: FileText, label: "Documents", value: `${data.documentCount}`, color: "text-blue-400 bg-blue-400/10 border-blue-400/20" },
              { icon: BarChart3, label: "Avg per Doc", value: `$${data.documentCount > 0 ? Math.round(data.totalAmount / data.documentCount).toLocaleString() : 0}`, color: "text-green-400 bg-green-400/10 border-green-400/20" },
            ].map((s) => (
              <Card key={s.label} className="border-border/50">
                <CardContent className="pt-5">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg border ${s.color}`}><s.icon className="w-4 h-4" /></div>
                    <div>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                      <p className="text-xl font-bold">{s.value}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="border-border/50">
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Spend by Vendor</CardTitle></CardHeader>
              <CardContent className="space-y-2.5">
                {data.byVendor.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">No data</p>
                  : data.byVendor.slice(0, 10).map(v => <BarRow key={v.vendor} label={v.vendor} value={v.totalAmount} max={maxVendor} />)}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Spend by Month</CardTitle></CardHeader>
              <CardContent className="space-y-2.5">
                {data.byMonth.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">No data</p>
                  : data.byMonth.map(m => <BarRow key={m.month} label={m.month} value={m.totalAmount} max={maxMonth} color="bg-blue-400" />)}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">By Status</CardTitle></CardHeader>
              <CardContent>
                {data.byStatus.map(s => (
                  <div key={s.status} className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0 text-sm">
                    <span className="capitalize text-muted-foreground">{s.status.replace("_", " ")}</span>
                    <div className="text-right">
                      <p className="font-semibold">${s.totalAmount.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{s.count} doc{s.count !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border/50">
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">By Type</CardTitle></CardHeader>
              <CardContent>
                {data.byType.map(t => (
                  <div key={t.type} className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0 text-sm">
                    <span className="capitalize text-muted-foreground">{t.type.replace("_", " ")}</span>
                    <div className="text-right">
                      <p className="font-semibold">${t.totalAmount.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{t.count} doc{t.count !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
