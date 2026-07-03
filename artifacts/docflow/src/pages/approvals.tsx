import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { api, type Document } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, XCircle, Eye, Clock, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { formatZAR } from "@/lib/currency";

const STEP_NAMES: Record<number, string> = { 1: "Reviewer", 2: "Manager", 3: "Finance/Admin" };

export default function Approvals() {
  const { data: docs = [], isLoading } = useQuery<Document[]>({
    queryKey: ["documents", "all-pending"],
    queryFn: () => api.get("/documents"),
    refetchInterval: 15000,
  });

  const pending = docs.filter(d => d.workflowStatus === "pending" || d.workflowStatus === "in_review");
  const [actionDoc, setActionDoc] = useState<{ doc: Document; action: "approve" | "reject" } | null>(null);
  const [comment, setComment] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => {
      if (!actionDoc) throw new Error("No document selected");
      const url = `/documents/${actionDoc.doc.id}/${actionDoc.action === "approve" ? "approve" : "reject"}`;
      return api.post(url, { comment });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast({ title: actionDoc?.action === "approve" ? "Approved" : "Rejected" });
      setActionDoc(null);
      setComment("");
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const groupedByStep = [1, 2, 3].map(step => ({
    step,
    name: STEP_NAMES[step],
    docs: pending.filter(d => d.currentStep === step),
  })).filter(g => g.docs.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Approval Queue</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{pending.length} document{pending.length !== 1 ? "s" : ""} awaiting action</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : pending.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-20 text-center text-muted-foreground">
            <div className="w-14 h-14 rounded-full bg-green-400/10 border border-green-400/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-7 h-7 text-green-400" />
            </div>
            <p className="font-semibold text-foreground">All clear!</p>
            <p className="text-sm mt-1">No documents pending approval right now.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-7">
          {groupedByStep.map(({ step, name, docs: stepDocs }) => (
            <div key={step}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-6 h-6 rounded-full bg-cyan-400/20 border border-cyan-400/30 text-cyan-400 text-xs font-bold flex items-center justify-center">{step}</div>
                <h2 className="font-semibold text-sm">{name}</h2>
                <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground border border-border/50">{stepDocs.length}</span>
              </div>
              <div className="space-y-2">
                {stepDocs.map(doc => (
                  <div key={doc.id} className="flex items-center justify-between p-3.5 rounded-xl border border-border/40 bg-card/60 hover:border-cyan-400/20 hover:bg-card transition-all">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center text-yellow-400 shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{doc.fileName}</p>
                          {doc.isDuplicate && <AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {doc.vendorName ?? "Unknown vendor"}
                          {doc.amount ? ` · ${formatZAR(doc.amount)}` : ""}
                          {doc.invoiceDate ? ` · ${doc.invoiceDate}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      <Link href={`/documents/${doc.id}`}>
                        <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-cyan-400 hover:bg-cyan-400/10">
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      <Button size="sm" className="bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold text-xs h-8" onClick={() => setActionDoc({ doc, action: "approve" })}>
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Approve
                      </Button>
                      <Button size="sm" variant="destructive" className="text-xs h-8" onClick={() => setActionDoc({ doc, action: "reject" })}>
                        <XCircle className="w-3.5 h-3.5 mr-1" />Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!actionDoc} onOpenChange={(open) => { if (!open) { setActionDoc(null); setComment(""); } }}>
        <DialogContent className="border-border/50 bg-card">
          <DialogHeader>
            <DialogTitle>{actionDoc?.action === "approve" ? "Approve" : "Reject"} Document</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">{actionDoc?.doc.fileName}</p>
            <Textarea placeholder="Optional comment..." value={comment} onChange={(e) => setComment(e.target.value)} rows={3} autoFocus className="bg-input border-border/60 focus-visible:ring-cyan-400/40" />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setActionDoc(null); setComment(""); }} className="border-border/60">Cancel</Button>
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className={actionDoc?.action === "approve" ? "bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold" : ""}
              variant={actionDoc?.action === "reject" ? "destructive" : "default"}
            >
              {actionDoc?.action === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
