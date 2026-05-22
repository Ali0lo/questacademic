"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Upload, FileText, Wand2, Loader2, CheckCircle2,
  AlertCircle, X, ScrollText,
} from "lucide-react";
import AppShell from "@/components/layout/AppShell";

type UploadState = "idle" | "extracting" | "parsing" | "saving" | "done" | "error";

const STATE_LABELS: Record<UploadState, string> = {
  idle:       "",
  extracting: "Deciphering the ancient scroll…",
  parsing:    "The Oracle is interpreting your syllabus…",
  saving:     "Inscribing quests into the realm…",
  done:       "Your campaign has been forged!",
  error:      "The ritual failed.",
};

export default function UploadPage() {
  const router = useRouter();
  const supabase = createClient();

  const [file, setFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState("");
  const [mode, setMode] = useState<"file" | "text">("file");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [newCampaignId, setNewCampaignId] = useState<string | null>(null);

  // ── Drag handlers ──────────────────────────────────────────
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);
  const onDragLeave = useCallback(() => setIsDragging(false), []);
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped?.type === "application/pdf") {
      setFile(dropped);
    }
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };

  // ── Main submit handler ────────────────────────────────────
  async function handleSubmit() {
    setErrorMessage("");
    setProgress(0);

    try {
      // 1. Get extracted text
      let syllabusText = "";

      if (mode === "file") {
        if (!file) return;
        setUploadState("extracting");
        setProgress(20);

        const formData = new FormData();
        formData.append("file", file);

        const extractRes = await fetch("/api/extract-pdf", {
          method: "POST",
          body: formData,
        });
        const extractData = await extractRes.json();

        if (!extractRes.ok) {
          throw new Error(extractData.error ?? "PDF extraction failed");
        }
        syllabusText = extractData.text;
      } else {
        if (textInput.trim().length < 50) {
          throw new Error("Please paste more syllabus content (at least 50 characters).");
        }
        syllabusText = textInput;
      }

      setProgress(40);
      setUploadState("parsing");

      // 2. Parse with AI
      const parseRes = await fetch("/api/parse-syllabus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: syllabusText }),
      });
      const parseData = await parseRes.json();

      if (!parseRes.ok) {
        throw new Error(parseData.error ?? "AI parsing failed");
      }

      setProgress(70);
      setUploadState("saving");

      // 3. Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // 4. Insert campaign
      const { data: campaign, error: campErr } = await supabase
        .from("campaigns")
        .insert({
          user_id:     user.id,
          course_name: parseData.campaign.course_name,
          course_code: parseData.campaign.course_code,
          description: parseData.campaign.description,
          total_quests: parseData.quests.length,
          completed_quests: 0,
        })
        .select()
        .single();

      if (campErr || !campaign) throw new Error(campErr?.message ?? "Failed to save campaign");

      // 5. Insert quests in bulk
      const questsToInsert = parseData.quests.map((q: {
        title: string;
        quest_type: string;
        description: string;
        due_date: string | null;
        xp_reward: number;
        status: string;
        order_index: number;
      }) => ({
        campaign_id: campaign.id,
        title:       q.title,
        quest_type:  q.quest_type,
        description: q.description,
        due_date:    q.due_date,
        xp_reward:   q.xp_reward,
        status:      q.status,
        order_index: q.order_index,
      }));

      const { error: questErr } = await supabase.from("quests").insert(questsToInsert);
      if (questErr) throw new Error(questErr.message);

      setProgress(100);
      setUploadState("done");
      setNewCampaignId(campaign.id);

      setTimeout(() => router.push(`/campaign/${campaign.id}`), 1200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setErrorMessage(message);
      setUploadState("error");
    }
  }

  const isLoading = ["extracting", "parsing", "saving"].includes(uploadState);
  const canSubmit = mode === "file" ? !!file : textInput.trim().length >= 50;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/30 mb-4 animate-pulse-glow">
            <ScrollText className="w-7 h-7 text-amber-400" />
          </div>
          <h1 className="text-2xl font-display font-bold text-slate-100 tracking-widest uppercase">
            Forge a New Campaign
          </h1>
          <p className="text-slate-400 font-body italic mt-2">
            Upload your course syllabus and the Oracle will transform it into an epic questline.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex rounded-lg border border-slate-700 overflow-hidden mb-6">
          {(["file", "text"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2.5 text-xs font-display tracking-widest uppercase transition-colors ${
                mode === m
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/40"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {m === "file" ? "📄 Upload PDF" : "📝 Paste Text"}
            </button>
          ))}
        </div>

        {/* Upload area */}
        {mode === "file" ? (
          <label
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`block relative rounded-xl border-2 border-dashed p-12 text-center cursor-pointer transition-all duration-200 ${
              isDragging
                ? "border-amber-500 bg-amber-500/10 glow-amber"
                : file
                ? "border-emerald-500/50 bg-emerald-500/5"
                : "border-slate-700 hover:border-slate-600 hover:bg-slate-800/30"
            }`}
          >
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              onChange={onFileChange}
            />
            {file ? (
              <div className="space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="font-display text-emerald-400 text-sm tracking-wide">{file.name}</p>
                <p className="text-slate-500 font-body text-xs">
                  {(file.size / 1024).toFixed(0)} KB
                </p>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setFile(null); }}
                  className="text-slate-500 hover:text-slate-300 text-xs flex items-center gap-1 mx-auto"
                >
                  <X className="w-3 h-3" /> Remove
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <Upload className={`w-10 h-10 mx-auto ${isDragging ? "text-amber-400 animate-bounce" : "text-slate-500"}`} />
                <div>
                  <p className="font-display text-slate-300 text-sm tracking-wide">
                    Drop your syllabus PDF here
                  </p>
                  <p className="text-slate-500 font-body text-xs mt-1">
                    or click to browse — max 10MB
                  </p>
                </div>
              </div>
            )}
          </label>
        ) : (
          <div className="relative">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste your syllabus text here…&#10;&#10;Include course name, assignments, exams, reading lists, due dates — the more detail, the better your questline."
              rows={12}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-xl px-4 py-4 text-slate-200 font-body text-sm placeholder:text-slate-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-colors resize-none"
            />
            <div className="absolute bottom-3 right-3 text-slate-600 font-body text-xs">
              {textInput.length} chars
            </div>
          </div>
        )}

        {/* Error */}
        {uploadState === "error" && errorMessage && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
            <p className="text-red-400 text-sm font-body">{errorMessage}</p>
          </div>
        )}

        {/* Progress bar */}
        {isLoading && (
          <div className="mt-6 space-y-3">
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-center text-amber-400/80 font-body italic text-sm">
              {STATE_LABELS[uploadState]}
            </p>
          </div>
        )}

        {/* Success */}
        {uploadState === "done" && (
          <div className="mt-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
            <p className="text-emerald-400 font-display text-sm tracking-wide">
              Campaign forged! Entering your questline…
            </p>
          </div>
        )}

        {/* Submit */}
        {uploadState !== "done" && (
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || isLoading}
            className="btn-rpg-primary w-full mt-6 flex items-center justify-center gap-2 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {STATE_LABELS[uploadState]}
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                Summon the Oracle
              </>
            )}
          </button>
        )}

        <p className="text-center text-slate-600 font-body text-xs mt-4 italic">
          The Oracle uses GPT-4o to craft your questline. This takes ~15–30 seconds.
        </p>
      </div>
    </AppShell>
  );
}
