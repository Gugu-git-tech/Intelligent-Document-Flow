import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { api, type Document } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, FileText, X, Loader2, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DocumentUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<"invoice" | "credit_note">("invoice");
  const [notes, setNotes] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("No file selected");
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentType", docType);
      if (notes) fd.append("notes", notes);
      return api.upload<Document>("/documents", fd);
    },
    onSuccess: async (doc) => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast({ title: "Uploaded successfully", description: "Running AI extraction..." });
      try {
        await api.post(`/documents/${doc.id}/extract`);
        qc.invalidateQueries({ queryKey: ["documents"] });
        toast({ title: "Extraction complete" });
      } catch {
        toast({ title: "Extraction failed", description: "Re-run it from the document page.", variant: "destructive" });
      }
      setLocation(`/documents/${doc.id}`);
    },
    onError: (e: Error) => {
      toast({ title: e.message.includes("Duplicate") ? "Duplicate detected" : "Upload failed", description: e.message, variant: "destructive" });
    },
  });

  const handleDrop = (e: React.DragEvent) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) setFile(f); };

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Upload Document</h1>
        <p className="text-muted-foreground text-sm mt-0.5">AI will extract vendor, amount, VAT, and invoice details automatically.</p>
      </div>

      <Card className="border-border/50">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Document File</CardTitle></CardHeader>
        <CardContent>
          <div
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${dragOver ? "border-cyan-400 bg-cyan-400/5" : "border-border/50 hover:border-cyan-400/40 hover:bg-cyan-400/5"}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <input ref={inputRef} type="file" className="hidden" accept=".pdf,.png,.jpg,.jpeg,.tiff,.webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-cyan-400" />
                <div className="text-left">
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <Button variant="ghost" size="icon" className="ml-1 text-muted-foreground hover:text-red-400" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center text-cyan-400 mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="font-medium">Drop your file here, or click to browse</p>
                <p className="text-sm text-muted-foreground">PDF, PNG, JPG, TIFF up to 20MB</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Document Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Document Type</Label>
            <Select value={docType} onValueChange={(v) => setDocType(v as "invoice" | "credit_note")}>
              <SelectTrigger className="bg-input border-border/60 focus:ring-cyan-400/40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="invoice">Invoice</SelectItem>
                <SelectItem value="credit_note">Credit Note</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Notes (optional)</Label>
            <Textarea placeholder="Add any additional notes..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="bg-input border-border/60 focus-visible:ring-cyan-400/40" />
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={() => uploadMutation.mutate()}
        disabled={!file || uploadMutation.isPending}
        size="lg"
        className="w-full bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[hsl(220_45%_8%)] font-semibold shadow-lg shadow-cyan-500/20"
      >
        {uploadMutation.isPending ? (
          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Uploading &amp; extracting...</>
        ) : (
          <><FileText className="w-4 h-4 mr-2" />Upload &amp; Extract Data</>
        )}
      </Button>

      <div className="rounded-xl border border-border/40 bg-card/40 p-4 text-sm text-muted-foreground space-y-1.5">
        <p className="font-medium text-foreground text-xs uppercase tracking-wider mb-2">What happens next</p>
        {["Document is securely stored and added to the workflow.", "AI extracts vendor name, invoice number, date, amount, and VAT.", "Duplicate detection checks for matching invoice numbers.", "Document enters the 3-step approval pipeline."].map((s, i) => (
          <p key={i}><span className="text-cyan-400 font-semibold">{i + 1}.</span> {s}</p>
        ))}
      </div>
    </div>
  );
}
