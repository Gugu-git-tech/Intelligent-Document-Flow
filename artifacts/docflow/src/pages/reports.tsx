import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type SpendReport } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BarChart3, Download, DollarSign, FileText, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function BarRow({ label, value, max, color = "bg-primary" }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-36 truncate text-muted-foreground shrink-0">{label}</span>
      <div className="flex-1 h-5 bg-muted rounded overflow-hidden">
        <div className={`h-full ${color} rounded transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-20 text-right font-medium shrink-0">${value.toLocaleString()}</span>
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
  const queryString = params.toString();

  const { data, isLoading } = useQuery<SpendReport>({
    queryKey: ["reports/spend", queryString],
    queryFn: () => api.get(`/reports/spend?${queryString}`),
  });

  const handleExport = async () => {
    try {
      const exportData = await api.get<{ headers: string[]; rows: Record<string, unknown>[] }>(`/reports/export?${queryString}`);
      const csv = [
        exportData.headers.join(","),
        ...exportData.rows.map(row =>
          exportData.headers.map(h => {
            const v = row[h];
            return typeof v === "string" && v.includes(",") ? `"${v}"` : v ?? "";
          }).join(",")
        ),
      ].join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "docflow-report.csv"; a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Export ready", description: "CSV downloaded." });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  const maxVendorAmount = data ? Math.max(...data.byVendor.map(v => v.totalAmount), 1) : 1;
  const maxMonthAmount = data ? Math.max(...data.byMonth.map(v => v.totalAmount), 1) : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground text-sm mt-1">Spend analytics and document breakdowns</p>
        </div>
        <Button variant="outline" onClick={handleExport}>
          <Download className="w-4 h-4 mr-2" />Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
        <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To" />
        <Input placeholder="Vendor" value={vendor} onChange={e => setVendor(e.target.value)} />
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="invoice">Invoices</SelectItem>
            <SelectItem value="credit_note">Credit Notes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : !data ? null : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-8 h-8 text-primary p-1.5 bg-primary/10 rounded-lg" />
                  <div>
                    <p className="text-xs text-muted-foreground">Total Spend</p>
                    <p className="text-2xl font-bold">${data.totalAmount.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-8 h-8 text-yellow-500 p-1.5 bg-yellow-500/10 rounded-lg" />
                  <div>
                    <p className="text-xs text-muted-foreground">Total VAT</p>
                    <p className="text-2xl font-bold">${data.totalVat.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <FileText className="w-8 h-8 text-blue-500 p-1.5 bg-blue-500/10 rounded-lg" />
                  <div>
                    <p className="text-xs text-muted-foreground">Documents</p>
                    <p className="text-2xl font-bold">{data.documentCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-8 h-8 text-green-500 p-1.5 bg-green-500/10 rounded-lg" />
                  <div>
                    <p className="text-xs text-muted-foreground">Avg per Doc</p>
                    <p className="text-2xl font-bold">
                      ${data.documentCount > 0 ? Math.round(data.totalAmount / data.documentCount).toLocaleString() : 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Spend by Vendor</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {data.byVendor.length === 0
                  ? <p className="text-muted-foreground text-sm text-center py-8">No data</p>
                  : data.byVendor.slice(0, 10).map(v => (
                    <BarRow key={v.vendor} label={v.vendor} value={v.totalAmount} max={maxVendorAmount} />
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Spend by Month</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {data.byMonth.length === 0
                  ? <p className="text-muted-foreground text-sm text-center py-8">No data</p>
                  : data.byMonth.map(m => (
                    <BarRow key={m.month} label={m.month} value={m.totalAmount} max={maxMonthAmount} color="bg-blue-500" />
                  ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">By Status</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.byStatus.map(s => (
                    <div key={s.status} className="flex items-center justify-between text-sm py-2 border-b border-border/50 last:border-0">
                      <span className="capitalize text-muted-foreground">{s.status.replace("_", " ")}</span>
                      <div className="text-right">
                        <p className="font-medium">${s.totalAmount.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">{s.count} doc{s.count !== 1 ? "s" : ""}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">By Document Type</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {data.byType.map(t => (
                    <div key={t.type} className="flex items-center justify-between text-sm py-2 border-b border-border/50 last:border-0">
                      <span className="capitalize text-muted-foreground">{t.type.replace("_", " ")}</span>
                      <div className="text-right">
                        <p className="font-medium">${t.totalAmount.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">{t.count} doc{t.count !== 1 ? "s" : ""}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
