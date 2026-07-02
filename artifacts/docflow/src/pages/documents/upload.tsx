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
      toast({ title: "Uploaded successfully", description: "Starting AI extraction..." });
      // auto-trigger extraction
      try {
        await api.post(`/documents/${doc.id}/extract`);
        qc.invalidateQueries({ queryKey: ["documents"] });
        toast({ title: "Extraction complete", description: "Document data has been extracted." });
      } catch {
        toast({ title: "Extraction failed", description: "You can re-run it from the document page.", variant: "destructive" });
      }
      setLocation(`/documents/${doc.id}`);
    },
    onError: (e: Error) => {
      if (e.message.includes("Duplicate")) {
        toast({ title: "Duplicate detected", description: e.message, variant: "destructive" });
      } else {
        toast({ title: "Upload failed", description: e.message, variant: "destructive" });
      }
    },
  });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) setFile(selected);
  };

  const isLoading = uploadMutation.isPending;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Upload Document</h1>
        <p className="text-muted-foreground text-sm mt-1">Upload an invoice or credit note. AI will extract data automatically.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Document File</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div
            className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
              dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/20"
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.tiff,.webp"
              onChange={handleFileSelect}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
                <div className="text-left">
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-2"
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Upload className="w-12 h-12 mx-auto text-muted-foreground opacity-40" />
                <div>
                  <p className="font-medium">Drop your file here, or click to browse</p>
                  <p className="text-sm text-muted-foreground mt-1">PDF, PNG, JPG, TIFF up to 20MB</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Document Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Document Type</Label>
            <Select value={docType} onValueChange={(v) => setDocType(v as "invoice" | "credit_note")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="invoice">Invoice</SelectItem>
                <SelectItem value="credit_note">Credit Note</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Add any additional notes about this document..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button
          onClick={() => uploadMutation.mutate()}
          disabled={!file || isLoading}
          size="lg"
          className="flex-1"
        >
          {isLoading ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Uploading &amp; extracting...</>
          ) : (
            <><FileText className="w-4 h-4 mr-2" />Upload &amp; Extract Data</>
          )}
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-card/30 p-4 text-sm text-muted-foreground space-y-1">
        <p className="font-medium text-foreground text-xs uppercase tracking-wider mb-2">What happens next</p>
        <p>1. Document is securely stored and added to the workflow.</p>
        <p>2. AI extracts vendor name, invoice number, date, amount, and VAT.</p>
        <p>3. Duplicate detection checks for matching invoice numbers.</p>
        <p>4. Document enters the 3-step approval pipeline.</p>
      </div>
    </div>
  );
}
