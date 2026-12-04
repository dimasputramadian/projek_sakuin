"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  FEEDBACK_STATUS_OPTIONS,
  isFeedbackStatus,
} from "@/lib/feedback";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FeedbackStatus } from "@/types/database";

const MAX_NOTE_LENGTH = 2000;

export function FeedbackAdminEditor({
  feedbackId,
  initialStatus,
  initialNote,
}: {
  feedbackId: string;
  initialStatus: FeedbackStatus;
  initialNote: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<FeedbackStatus>(initialStatus);
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isFeedbackStatus(status)) {
      setError("Pilih status feedback yang valid.");
      return;
    }

    if (note.trim().length > MAX_NOTE_LENGTH) {
      setError(`Catatan admin maksimal ${MAX_NOTE_LENGTH} karakter.`);
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.rpc(
        "admin_update_feedback",
        {
          p_id: feedbackId,
          p_status: status,
          p_admin_note: note.trim() || null,
        }
      );

      if (updateError) throw updateError;

      setSuccess("Status dan catatan admin berhasil disimpan.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan perubahan feedback."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#C94A38]/40 bg-[#FBE9E7] px-3 py-2 text-xs text-[#C94A38]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-[#2A7B6F]/40 bg-[#E3F3F0] px-3 py-2 text-xs text-[#2A7B6F]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="feedback-status">Status penanganan</Label>
        <Select
          value={status}
          onValueChange={(value) => {
            if (isFeedbackStatus(value)) setStatus(value);
          }}
          disabled={saving}
        >
          <SelectTrigger id="feedback-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FEEDBACK_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="feedback-admin-note">Catatan admin</Label>
          <span
            className={`text-[11px] tabular-nums ${
              note.length > MAX_NOTE_LENGTH
                ? "text-[#C94A38]"
                : "text-[#6E5E56]"
            }`}
          >
            {note.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>
        <Textarea
          id="feedback-admin-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Catatan internal untuk tim, tidak terlihat oleh pengirim..."
          maxLength={MAX_NOTE_LENGTH}
          rows={5}
          disabled={saving}
        />
        <p className="text-[11px] text-[#6E5E56]">
          Catatan ini hanya tersedia di area admin.
        </p>
      </div>

      <Button type="submit" disabled={saving} className="w-full sm:w-auto">
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Simpan Perubahan
          </>
        )}
      </Button>
    </form>
  );
}
