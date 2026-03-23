"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useCallback, Suspense } from "react";

interface UploadedDoc {
  id: string;
  filename: string;
  status: "uploading" | "classifying" | "extracting" | "extracted" | "failed";
  formType?: string;
  confidence?: number;
}

function UploadPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("session");
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [dragging, setDragging] = useState(false);

  const uploadFile = useCallback(async (file: File) => {
    if (!sessionId) return;

    const tempId = `temp-${Date.now()}`;
    setDocuments((prev) => [...prev, { id: tempId, filename: file.name, status: "uploading" }]);

    try {
      // Upload
      const formData = new FormData();
      formData.append("file", file);
      formData.append("sessionId", sessionId);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) throw new Error(uploadData.error);

      setDocuments((prev) =>
        prev.map((d) => (d.id === tempId ? { ...d, id: uploadData.id, status: "classifying" } : d))
      );

      // Extract
      const extractRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: uploadData.id, sessionId }),
      });
      const extractData = await extractRes.json();

      if (!extractRes.ok) {
        setDocuments((prev) =>
          prev.map((d) => (d.id === uploadData.id ? { ...d, status: "failed" } : d))
        );
        return;
      }

      setDocuments((prev) =>
        prev.map((d) =>
          d.id === uploadData.id
            ? {
                ...d,
                status: "extracted",
                formType: extractData.formType,
                confidence: extractData.confidence,
              }
            : d
        )
      );
    } catch {
      setDocuments((prev) =>
        prev.map((d) => (d.id === tempId ? { ...d, status: "failed" } : d))
      );
    }
  }, [sessionId]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const files = Array.from(e.dataTransfer.files);
      files.forEach(uploadFile);
    },
    [uploadFile]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      files.forEach(uploadFile);
    },
    [uploadFile]
  );

  const allDone = documents.length > 0 && documents.every((d) => d.status === "extracted" || d.status === "failed");
  const hasExtracted = documents.some((d) => d.status === "extracted");

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Upload Tax Documents</h1>
      <p className="text-muted-foreground mb-6">
        Upload your W-2, 1099-NEC, 1099-K, or 1098-T documents. We support PDF, PNG, and JPG.
      </p>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
          dragging ? "border-primary bg-accent" : "border-border hover:border-primary/50"
        }`}
      >
        <div className="text-4xl mb-3">📄</div>
        <p className="font-medium mb-1">Drag & drop documents here</p>
        <p className="text-sm text-muted-foreground mb-4">or click to browse</p>
        <label className="cursor-pointer inline-block rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors">
          Choose Files
          <input
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {/* Supported forms info */}
      <div className="mt-4 flex gap-2 justify-center">
        {["W-2", "1099-NEC", "1099-K", "1098-T"].map((form) => (
          <span key={form} className="text-xs px-2 py-1 bg-muted rounded-full text-muted-foreground">
            {form}
          </span>
        ))}
      </div>

      {/* Document list */}
      {documents.length > 0 && (
        <div className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold">Uploaded Documents</h2>
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between rounded-lg border p-4"
            >
              <div>
                <p className="font-medium text-sm">{doc.filename}</p>
                {doc.formType && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Detected: {doc.formType} ({Math.round((doc.confidence || 0) * 100)}% confidence)
                  </p>
                )}
              </div>
              <StatusBadge status={doc.status} />
            </div>
          ))}
        </div>
      )}

      {/* Continue button */}
      {allDone && hasExtracted && (
        <div className="mt-8 text-center">
          <button
            onClick={() => router.push(`/review?session=${sessionId}`)}
            className="rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Continue to Review
          </button>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; classes: string }> = {
    uploading: { label: "Uploading...", classes: "bg-muted text-muted-foreground" },
    classifying: { label: "Classifying...", classes: "bg-accent text-accent-foreground" },
    extracting: { label: "Extracting...", classes: "bg-accent text-accent-foreground" },
    extracted: { label: "Extracted", classes: "bg-success-light text-success" },
    failed: { label: "Failed", classes: "bg-danger-light text-danger" },
  };
  const c = config[status] || config.uploading;
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${c.classes}`}>
      {c.label}
    </span>
  );
}

export default function UploadPage() {
  return (
    <Suspense fallback={<div className="text-center py-20">Loading...</div>}>
      <UploadPageContent />
    </Suspense>
  );
}
