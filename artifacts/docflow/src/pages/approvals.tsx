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

const STEP_NAMES: Record<number, string> = { 1: "Reviewer", 2: "Manager", 3: "Finance/Admin" };

export default function Approvals() {
  const { data: docs = [], isLoading } = useQuery<Document[]>({
    queryKey: ["documents", "pending"],
    queryFn: () => api.get("/documents?status=pending"),
    refetchInterval: 15000,
  });

  const { data: inReview = [] } = useQuery<Document[]>({
    queryKey: ["documents", "in_review"],
    queryFn: () => api.get("/documents?status=pending"),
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
      toast({ title: actionDoc?.action === "approve" ? "Document approved" : "Document rejected" });
      setActionDoc(null);
      setComment("");
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const groupedByStep = [1, 2, 3].map(step => ({
    step,
    name: STEP_NAMES[step],
    docs: pending.filter(d => d.currentStep === step),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Approval Queue</h1>
        <p className="text-muted-foreground text-sm mt-1">{pending.length} document{pending.length !== 1 ? "s" : ""} awaiting action</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : pending.length === 0 ? (
        <Card>
          <CardContent className="py-20 text-center text-muted-foreground">
            <CheckCircle2 className="w-16 h-16 mx-auto mb-4 opacity-20 text-green-400" />
            <p className="text-lg font-medium">All clear!</p>
            <p className="text-sm mt-1">No documents are pending approval right now.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {groupedByStep.filter(g => g.docs.length > 0).map(({ step, name, docs: stepDocs }) => (
            <div key={step}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-7 h-7 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">{step}</div>
                <h2 className="font-semibold">{name}</h2>
                <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{stepDocs.length}</span>
              </div>
              <div className="space-y-2">
                {stepDocs.map(doc => (
                  <div key={doc.id} className="flex items-center justify-between p-4 rounded-lg border border-border bg-card/50 hover:bg-card/80 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <Clock className="w-4 h-4 text-yellow-500 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{doc.fileName}</p>
                          {doc.isDuplicate && (
                            <span className="flex items-center gap-1 text-xs text-orange-400">
                              <AlertTriangle className="w-3 h-3" />Duplicate
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {doc.vendorName ?? "Unknown vendor"}
                          {doc.amount ? ` · $${doc.amount.toLocaleString()}` : ""}
                          {doc.invoiceDate ? ` · ${doc.invoiceDate}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-4">
                      <Link href={`/documents/${doc.id}`}>
                        <Button variant="ghost" size="icon" title="View"><Eye className="w-4 h-4" /></Button>
                      </Link>
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => setActionDoc({ doc, action: "approve" })}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setActionDoc({ doc, action: "reject" })}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDoc?.action === "approve" ? "Approve" : "Reject"} Document
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">{actionDoc?.doc.fileName}</p>
            <Textarea
              placeholder="Optional comment..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setActionDoc(null); setComment(""); }}>Cancel</Button>
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className={actionDoc?.action === "approve" ? "bg-green-600 hover:bg-green-700" : ""}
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
