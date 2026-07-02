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

const STEP_NAMES: Record<number, string> = { 1: "Reviewer", 2: "Manager", 3: "Finance/Admin" };

const STATUS_COLORS: Record<string, string> = {
  approved: "bg-green-500/20 text-green-400 border-green-500/30",
  rejected: "bg-red-500/20 text-red-400 border-red-500/30",
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  in_review: "bg-blue-500/20 text-blue-400 border-blue-500/30",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-3 py-1 text-xs rounded-full border font-medium capitalize ${STATUS_COLORS[status] ?? "bg-muted text-muted-foreground"}`}>
      {status.replace("_", " ")}
    </span>
  );
}

function Field({ label, value, icon: Icon }: { label: string; value?: string | number | null; icon?: React.ElementType }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-4 h-4 text-muted-foreground" />}
        <p className="font-medium">{value ?? <span className="text-muted-foreground italic">Not extracted</span>}</p>
      </div>
    </div>
  );
}

export default function DocumentDetail({ id }: { id: string }) {
  const docId = parseInt(id);
  const [comment, setComment] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: doc, isLoading: docLoading } = useQuery<Document>({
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
      toast({ title: "Document approved", description: `Moved to step ${(doc?.currentStep ?? 0) + 1}` });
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["document", docId] });
      toast({ title: "Extraction complete" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (docLoading) return <div className="space-y-4"><Skeleton className="h-8 w-32" /><Skeleton className="h-64" /></div>;
  if (!doc) return <div className="text-center py-20 text-muted-foreground">Document not found. <Link href="/documents"><span className="underline text-foreground cursor-pointer">Back to list</span></Link></div>;

  const isFinalized = doc.workflowStatus === "approved" || doc.workflowStatus === "rejected";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/documents">
          <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">{doc.fileName}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-muted-foreground capitalize">{doc.documentType.replace("_", " ")}</span>
            <span className="text-muted-foreground">·</span>
            <StatusBadge status={doc.workflowStatus} />
            {doc.isDuplicate && <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30"><AlertTriangle className="w-3 h-3" />Duplicate</span>}
          </div>
        </div>
        {doc.extractionStatus === "pending" && (
          <Button variant="outline" size="sm" onClick={() => extractMutation.mutate()} disabled={extractMutation.isPending}>
            <RefreshCw className={`w-4 h-4 mr-2 ${extractMutation.isPending ? "animate-spin" : ""}`} />
            Extract Data
          </Button>
        )}
      </div>

      {doc.isDuplicate && doc.duplicateOfId && (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-400">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Potential duplicate detected</p>
            <p className="text-sm mt-1">This document may be a duplicate of <Link href={`/documents/${doc.duplicateOfId}`}><span className="underline cursor-pointer">Document #{doc.duplicateOfId}</span></Link>. Please review before approving.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><FileText className="w-4 h-4" />Extracted Data</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Field label="Vendor" value={doc.vendorName} icon={User} />
            <Field label="Invoice #" value={doc.invoiceNumber} icon={Hash} />
            <Field label="Invoice Date" value={doc.invoiceDate} icon={Calendar} />
            <Field label="Currency" value={doc.currency} />
            <Field label="Amount (excl. VAT)" value={doc.amount ? `$${doc.amount.toLocaleString()}` : null} icon={DollarSign} />
            <Field label="VAT Amount" value={doc.vatAmount ? `$${doc.vatAmount.toLocaleString()}` : null} icon={DollarSign} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Approval Pipeline</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3 mb-4">
              {[1, 2, 3].map((step) => {
                const stepHistory = steps.filter(s => s.step === step);
                const lastAction = stepHistory[stepHistory.length - 1];
                const isCurrent = doc.currentStep === step;
                const isPast = steps.some(s => s.step === step && s.action === "approved");
                return (
                  <div key={step} className={`flex items-start gap-3 p-3 rounded-lg ${isCurrent && !isFinalized ? "bg-primary/10 border border-primary/30" : "bg-muted/20"}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isPast ? "bg-green-500 text-white" : isCurrent ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                      {isPast ? "✓" : step}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{STEP_NAMES[step]}</p>
                      {lastAction && (
                        <div className="text-xs text-muted-foreground mt-1">
                          <span className={lastAction.action === "approved" ? "text-green-400" : "text-red-400"}>
                            {lastAction.action === "approved" ? "✓ Approved" : "✗ Rejected"}
                          </span>
                          {" "}by {lastAction.actorName} · {new Date(lastAction.createdAt).toLocaleString()}
                          {lastAction.comment && <p className="mt-1 italic">"{lastAction.comment}"</p>}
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
        <Card>
          <CardHeader><CardTitle className="text-base">Take Action — Step {doc.currentStep}: {STEP_NAMES[doc.currentStep]}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Optional comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
            />
            <div className="flex gap-3">
              <Button
                onClick={() => approveMutation.mutate()}
                disabled={approveMutation.isPending || rejectMutation.isPending}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                {doc.currentStep >= 3 ? "Final Approve" : `Approve → Step ${doc.currentStep + 1}`}
              </Button>
              <Button
                variant="destructive"
                onClick={() => rejectMutation.mutate()}
                disabled={approveMutation.isPending || rejectMutation.isPending}
                className="flex-1"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {doc.notes && (
        <Card>
          <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
          <CardContent><p className="text-muted-foreground">{doc.notes}</p></CardContent>
        </Card>
      )}
    </div>
  );
}
