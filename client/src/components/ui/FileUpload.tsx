import { useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "./index";

export function FileUpload({ onUploaded, label = "Upload photo" }: { onUploaded: (url: string) => void; label?: string }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const token = localStorage.getItem("maleda_token");
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onUploaded(data.url);
      setPreview(data.url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-stone-300 p-4 hover:border-emerald-500 dark:border-stone-600 dark:hover:border-emerald-500">
        <Upload className="mb-2 h-6 w-6 text-stone-400 dark:text-stone-500" />
        <span className="text-sm text-stone-500 dark:text-stone-400">{uploading ? "Uploading..." : label}</span>
        <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleFile} disabled={uploading} />
      </label>
      {preview && (
        <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
          Uploaded: <a href={preview} target="_blank" rel="noreferrer" className="underline">{preview}</a>
        </p>
      )}
    </div>
  );
}
