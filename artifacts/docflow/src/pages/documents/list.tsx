import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useSearch } from "wouter";
import { api, type Document } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Upload, Search, Files, Trash2, Eye, AlertTriangle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatZAR } from "@/lib/currency";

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

export default function DocumentList() {
  const queryString = useSearch();
  const [search, setSearch] = useState(() => new URLSearchParams(queryString).get("search") ?? "");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const { toast } = useToast();
  const qc = useQueryClient();

  useEffect(() => {
    const q = new URLSearchParams(queryString).get("search");
    if (q) setSearch(q);
  }, [queryString]);

  const { data: docs = [], isLoading } = useQuery<Document[]>({
    queryKey: ["documents", status, type],
    queryFn: () => {
      const params = new URLSearchParams();
      if (status !== "all") params.set("status", status);
      if (type !== "all") params.set("type", type);
      return api.get(`/documents?${params}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/documents/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["documents"] }); toast({ title: "Document deleted" }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const extractMutation = useMutation({
    mutationFn: (id: number) => api.post(`/documents/${id}/extract`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["documents"] }); toast({ title: "Extraction complete" }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const filtered = docs.filter((d) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return d.fileName.toLowerCase().includes(q) || d.vendorName?.toLowerCase().includes(q) || d.invoiceNumber?.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Documents</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{filtered.length} document{filtered.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/documents/upload">
          <Button className="bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold shadow-sm shadow-cyan-500/20">
            <Upload className="w-4 h-4 mr-2" />Upload
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, vendor, invoice #..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-input border-border/60 focus-visible:ring-cyan-400/40" />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full sm:w-38 bg-input border-border/60">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-full sm:w-38 bg-input border-border/60">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="invoice">Invoices</SelectItem>
            <SelectItem value="credit_note">Credit Notes</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
      ) : filtered.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-20 text-center text-muted-foreground">
            <Files className="w-14 h-14 mx-auto mb-4 opacity-15" />
            <p className="font-medium">No documents found</p>
            <p className="text-sm mt-1 mb-5">Upload an invoice or credit note to get started.</p>
            <Link href="/documents/upload">
              <Button variant="outline" className="border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10">Upload Document</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border/50 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border/50">
              <tr className="bg-muted/20">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">File</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Vendor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">Amount</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Date</th>
                <th className="px-4 py-3 w-24"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 shrink-0">
                        <Files className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <p className="font-medium truncate max-w-[160px]">{doc.fileName}</p>
                        <p className="text-xs text-muted-foreground capitalize">{doc.documentType.replace("_", " ")}</p>
                      </div>
                      {doc.isDuplicate && <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-label="Duplicate detected" />}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground hidden sm:table-cell">
                    {doc.vendorName ?? <span className="italic opacity-40 text-xs">Not extracted</span>}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {doc.amount ? <span className="font-semibold">{formatZAR(doc.amount)}</span> : <span className="text-muted-foreground opacity-40">—</span>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={doc.workflowStatus} /></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground hidden lg:table-cell">{new Date(doc.uploadedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-0.5 justify-end">
                      {doc.extractionStatus === "pending" && (
                        <Button variant="ghost" size="icon" title="Extract data" onClick={() => extractMutation.mutate(doc.id)} disabled={extractMutation.isPending} className="w-7 h-7 text-muted-foreground hover:text-cyan-400">
                          <RefreshCw className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Link href={`/documents/${doc.id}`}>
                        <Button variant="ghost" size="icon" title="View" className="w-7 h-7 text-muted-foreground hover:text-cyan-400">
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" title="Delete" onClick={() => { if (confirm("Delete this document?")) deleteMutation.mutate(doc.id); }} className="w-7 h-7 text-muted-foreground hover:text-red-400">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
