import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, Upload } from 'lucide-react';
import { optionalAuthFetch } from '../lib/firebase.ts';

export function FadeIn({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PageWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

interface FileUploadFieldProps {
  label: string;
  helperText?: string;
  category: 'doctor_credential' | 'nurse_resume' | 'nurse_certificate' | 'service_image' | 'site_media';
  accept?: string;
  onUploaded: (result: { id: number; originalName: string; publicUrl: string | null }) => void;
  useAuth?: boolean;
}

export function FileUploadField({
  label,
  helperText = 'PDF, JPG, PNG, WebP, or DOC/DOCX · Max 5 MB',
  category,
  accept = '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx',
  onUploaded,
}: FileUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be 5 MB or less.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('file', file);
      const res = await optionalAuthFetch('/api/uploads', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed.');
      }
      setUploadedName(data.file.originalName);
      onUploaded({
        id: data.file.id,
        originalName: data.file.originalName,
        publicUrl: data.publicUrl ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <span className="cervi-label">{label}</span>
      <label className="group flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#102C46]/25 bg-[#F5F9FC] px-4 py-3.5 transition-colors hover:border-[#13A89E] hover:bg-[#DDF5F1]/30">
        <div className="flex items-center gap-3 min-w-0">
          {uploading ? (
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#13A89E]" />
          ) : uploadedName ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0E877F]" />
          ) : (
            <Upload className="h-5 w-5 shrink-0 text-[#102C46]/60 group-hover:text-[#13A89E]" />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#102C46]">
              {uploading ? 'Uploading document…' : uploadedName || 'Choose file to upload'}
            </p>
            <p className="text-xs text-[#233746]/65">{helperText}</p>
          </div>
        </div>
        <span className="shrink-0 text-xs font-semibold text-[#0E877F]">
          {uploadedName ? 'Replace' : 'Browse'}
        </span>
        <input type="file" className="sr-only" accept={accept} onChange={handleChange} disabled={uploading} />
      </label>
      {error && <p className="mt-1.5 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}
