import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { api, type Document, type ApprovalStep } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, CheckCircle2, XCircle, RefreshCw, AlertTriangle, FileText, User, Calendar, DollarSign, Hash } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatZAR } from "@/lib/currency";

const STEP_NAMES: Record<number, string> = { 1: "Reviewer", 2: "Manager", 3: "Finance/Admin" };

const STATUS_STYLES: Record<string, string> = {
  approved: "bg-green-400/10 text-green-400 border-green-400/20",
  rejected: "bg-red-400/10 text-red-400 border-red-400/20",
  pending: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
  in_review: "bg-cyan-400/10 text-cyan-400 border-cyan-400/20",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2.5 py-0.5 text-xs rounded-md border font-medium capitalize ${STATUS_STYLES[status] ?? "bg-muted text-muted-foreground border-border"}`}>
      {status.replace("_", " ")}
    </span>
  );
}

function Field({ label, value, icon: Icon }: { label: string; value?: string | number | null; icon?: React.ElementType }) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">{label}</p>
      <div className="flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5 text-muted-foreground" />}
        <p className="text-sm font-medium">{value ?? <span className="text-muted-foreground/50 italic text-xs">Not extracted</span>}</p>
      </div>
    </div>
  );
}

export default function DocumentDetail({ id }: { id: string }) {
  const docId = parseInt(id);
  const [comment, setComment] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: doc, isLoading } = useQuery<Document>({
    queryKey: ["document", docId],
    queryFn: () => api.get(`/documents/${docId}`),
    enabled: !isNaN(docId),
  });

  const { data: steps = [] } = useQuery<ApprovalStep[]>({
    queryKey: ["approvals", docId],
    queryFn: () => api.get(`/documents/${docId}/approvals`),
    enabled: !isNaN(docId),
  });

  const approveMutation = useMutation({
    mutationFn: () => api.post(`/documents/${docId}/approve`, { comment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document", docId] });
      qc.invalidateQueries({ queryKey: ["approvals", docId] });
      qc.invalidateQueries({ queryKey: ["documents"] });
      setComment("");
      toast({ title: "Document approved" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: () => api.post(`/documents/${docId}/reject`, { comment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document", docId] });
      qc.invalidateQueries({ queryKey: ["approvals", docId] });
      qc.invalidateQueries({ queryKey: ["documents"] });
      setComment("");
      toast({ title: "Document rejected" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const extractMutation = useMutation({
    mutationFn: () => api.post(`/documents/${docId}/extract`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["document", docId] }); toast({ title: "Extraction complete" }); },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-40" /><Skeleton className="h-64" /></div>;
  if (!doc) return (
    <div className="text-center py-20 text-muted-foreground">
      Document not found. <Link href="/documents"><span className="text-cyan-400 underline cursor-pointer">Back to list</span></Link>
    </div>
  );

  const isFinalized = doc.workflowStatus === "approved" || doc.workflowStatus === "rejected";

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/documents">
          <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-cyan-400 hover:bg-cyan-400/10">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">{doc.fileName}</h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-xs text-muted-foreground capitalize">{doc.documentType.replace("_", " ")}</span>
            <span className="text-muted-foreground/40">·</span>
            <StatusBadge status={doc.workflowStatus} />
            {doc.isDuplicate && (
              <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-md bg-orange-400/10 text-orange-400 border border-orange-400/20">
                <AlertTriangle className="w-3 h-3" />Duplicate
              </span>
            )}
          </div>
        </div>
        {doc.extractionStatus === "pending" && (
          <Button variant="outline" size="sm" onClick={() => extractMutation.mutate()} disabled={extractMutation.isPending} className="border-cyan-400/30 text-cyan-400 hover:bg-cyan-400/10">
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${extractMutation.isPending ? "animate-spin" : ""}`} />Extract
          </Button>
        )}
      </div>

      {doc.isDuplicate && doc.duplicateOfId && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-orange-400/20 bg-orange-400/5 text-orange-400">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Potential duplicate detected</p>
            <p className="text-orange-400/80 mt-0.5">This may duplicate <Link href={`/documents/${doc.duplicateOfId}`}><span className="underline cursor-pointer">Document #{doc.duplicateOfId}</span></Link>. Review before approving.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-cyan-400" />Extracted Data
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-5">
            <Field label="Vendor" value={doc.vendorName} icon={User} />
            <Field label="Invoice #" value={doc.invoiceNumber} icon={Hash} />
            <Field label="Invoice Date" value={doc.invoiceDate} icon={Calendar} />
            <Field label="Currency" value={doc.currency} />
            <Field label="Amount (excl. VAT)" value={doc.amount ? formatZAR(doc.amount) : null} icon={DollarSign} />
            <Field label="VAT Amount" value={doc.vatAmount ? formatZAR(doc.vatAmount) : null} icon={DollarSign} />
            <Field label="Confidence Score" value={doc.confidenceScore != null ? `${Math.round(doc.confidenceScore * 100)}%` : null} />
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Approval Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2.5 mb-4">
              {[1, 2, 3].map((step) => {
                const stepHistory = steps.filter(s => s.step === step);
                const last = stepHistory[stepHistory.length - 1];
                const isPast = steps.some(s => s.step === step && s.action === "approved");
                const isCurrent = doc.currentStep === step && !isFinalized;
                return (
                  <div key={step} className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${isCurrent ? "bg-cyan-400/5 border-cyan-400/20" : "border-border/30 bg-muted/10"}`}>
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${isPast ? "bg-green-400 text-[hsl(220_45%_8%)]" : isCurrent ? "bg-cyan-400 text-[hsl(220_45%_8%)]" : "bg-muted text-muted-foreground"}`}>
                      {isPast ? "✓" : step}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{STEP_NAMES[step]}</p>
                      {last && (
                        <div className="text-xs text-muted-foreground mt-0.5">
                          <span className={last.action === "approved" ? "text-green-400" : "text-red-400"}>
                            {last.action === "approved" ? "✓ Approved" : "✗ Rejected"}
                          </span>
                          {" "}by {last.actorName}
                          {last.comment && <p className="italic mt-0.5 text-muted-foreground/70">"{last.comment}"</p>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {!isFinalized && (
        <Card className="border-cyan-400/20 bg-cyan-400/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
              Take Action — Step {doc.currentStep}: {STEP_NAMES[doc.currentStep]}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea placeholder="Optional comment..." value={comment} onChange={(e) => setComment(e.target.value)} rows={2} className="bg-input border-border/60 focus-visible:ring-cyan-400/40" />
            <div className="flex gap-3">
              <Button onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending || rejectMutation.isPending} className="flex-1 bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                {doc.currentStep >= 3 ? "Final Approve" : `Approve → Step ${doc.currentStep + 1}`}
              </Button>
              <Button variant="destructive" onClick={() => rejectMutation.mutate()} disabled={approveMutation.isPending || rejectMutation.isPending} className="flex-1">
                <XCircle className="w-4 h-4 mr-2" />Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {doc.notes && (
        <Card className="border-border/50">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Notes</CardTitle></CardHeader>
          <CardContent><p className="text-sm text-muted-foreground">{doc.notes}</p></CardContent>
        </Card>
      )}
    </div>
  );
}
