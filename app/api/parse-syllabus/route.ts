import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

// ─── Types matching our Supabase schema ──────────────────────────────────────

export type QuestType = "assignment" | "exam" | "reading" | "project" | "quiz";
export type QuestStatus = "locked" | "available" | "completed";

export interface ParsedQuest {
  title: string;
  quest_type: QuestType;
  description: string;
  due_date: string | null; // ISO 8601 or null
  xp_reward: number;
  status: QuestStatus;
  order_index: number; // for visual quest chain ordering
}

export interface ParsedCampaign {
  course_name: string;
  course_code: string;
  description: string;
}

export interface ParseSyllabusResponse {
  campaign: ParsedCampaign;
  quests: ParsedQuest[];
}

// ─── XP Reward Logic ─────────────────────────────────────────────────────────
// GPT is instructed to assign XP, but we also validate/clamp on our side.

function clampXP(raw: number, quest_type: QuestType): number {
  const ranges: Record<QuestType, [number, number]> = {
    reading: [25, 75],
    assignment: [75, 150],
    quiz: [50, 100],
    project: [150, 300],
    exam: [200, 500],
  };
  const [min, max] = ranges[quest_type] ?? [50, 100];
  return Math.min(max, Math.max(min, Math.round(raw)));
}

// ─── System Prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `
You are an expert academic syllabus parser and RPG game designer.
Your job is to convert a raw course syllabus into a structured JSON object that powers
a gamified learning experience called "QuestAcademic".

## OUTPUT CONTRACT
You MUST return ONLY a single valid JSON object — no markdown, no explanation, no code fences.
The JSON must match this exact TypeScript type:

{
  "campaign": {
    "course_name": string,        // Full course title (e.g. "Introduction to Machine Learning")
    "course_code": string,        // Course code if present (e.g. "CS 4780"), or "" if absent
    "description": string         // 1-2 sentence RPG-flavored description of the course arc
  },
  "quests": Array<{
    "title": string,              // Short, punchy RPG-style quest title (max 8 words). Transform boring syllabus titles.
    "quest_type": "assignment" | "exam" | "reading" | "project" | "quiz",
    "description": string,        // 2-3 sentence RPG lore description of what this quest entails
    "due_date": string | null,    // ISO 8601 date string (e.g. "2024-03-15") or null if not specified
    "xp_reward": number,          // XP value: reading=25-75, assignment=75-150, quiz=50-100, project=150-300, exam=200-500
    "status": "locked" | "available" | "completed", // First quest = "available", rest = "locked"
    "order_index": number         // 0-based sequential order of this quest in the campaign
  }>
}

## RULES FOR QUEST GENERATION
1. TRANSFORM: Never copy raw syllabus text verbatim. Transform dull academic language into exciting RPG quest titles.
   - BAD:  "Homework 1: Linear Regression"
   - GOOD: "The Oracle's First Equation"
2. CLASSIFY: Map syllabus items to quest types accurately.
   - Readings / chapters / watch videos → "reading"
   - Homework / problem sets / worksheets → "assignment"
   - Midterm / final / test → "exam"
   - Term paper / capstone / group work → "project"
   - Quiz / pop quiz / short test → "quiz"
3. ORDER: Respect chronological order from the syllabus. order_index starts at 0.
4. STATUS: ONLY the very first quest (order_index: 0) should have status "available". All others start "locked".
5. DATES: Parse dates as best you can into ISO 8601 format. If year is ambiguous, infer from context. If truly absent, use null.
6. DESCRIPTIONS: Write lore descriptions in second person ("You must...", "The ancient scrolls reveal..."). Keep them immersive but clearly describe the actual academic task.
7. XP: Harder/larger tasks get more XP. Exams and projects should feel like major boss battles.
8. COMPREHENSIVENESS: Extract EVERY gradeable item and major reading assignment. Do not skip anything.
9. If the input is not a valid syllabus or is too short to parse, return: { "error": "Invalid syllabus content" }

## EXAMPLE TRANSFORMATION
Input: "Midterm Exam covering chapters 1-6, worth 20% of grade. March 14th."
Output quest:
{
  "title": "Trial of the Six Seals",
  "quest_type": "exam",
  "description": "You face the Trial of the Six Seals — a brutal test of all knowledge gathered since your journey began. The ancient proctors will judge your mastery of the first six chapters. Prepare well, for this battle determines your standing in the realm.",
  "due_date": "2024-03-14",
  "xp_reward": 350,
  "status": "locked",
  "order_index": 5
}
`.trim();

// ─── Route Handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";

    let syllabusText = "";

    // ── Accept either JSON body { text: string } or multipart form-data with a PDF text field ──
    if (contentType.includes("application/json")) {
      const body = await req.json();
      syllabusText = body.text ?? "";
    } else if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      syllabusText = (form.get("text") as string) ?? "";
      // If a raw PDF file is sent, the caller should extract text client-side or via
      // a separate /api/extract-pdf route before calling this endpoint.
      // We accept the extracted text here for clean separation of concerns.
    } else {
      return NextResponse.json(
        { error: "Unsupported content type. Send JSON { text } or multipart text field." },
        { status: 415 }
      );
    }

    if (!syllabusText || syllabusText.trim().length < 50) {
      return NextResponse.json(
        { error: "Syllabus text is too short or empty. Please provide at least 50 characters." },
        { status: 400 }
      );
    }

    // ── Trim to protect against runaway token costs (~12k chars ≈ 3k tokens of context) ──
    const trimmedText = syllabusText.trim().slice(0, 12000);

    // ── Call OpenAI with JSON mode ──────────────────────────────────────────────
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      temperature: 0.7, // slight creativity for RPG flavor
      max_tokens: 4096,
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: `Here is the course syllabus to parse:\n\n---\n${trimmedText}\n---`,
        },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content;

    if (!rawContent) {
      return NextResponse.json(
        { error: "OpenAI returned an empty response." },
        { status: 502 }
      );
    }

    // ── Parse & Validate ────────────────────────────────────────────────────────
    let parsed: ParseSyllabusResponse & { error?: string };

    try {
      parsed = JSON.parse(rawContent);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse OpenAI JSON response.", raw: rawContent },
        { status: 502 }
      );
    }

    // Propagate model-level error
    if ("error" in parsed && parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 422 });
    }

    // Validate top-level shape
    if (!parsed.campaign || !Array.isArray(parsed.quests)) {
      return NextResponse.json(
        { error: "Malformed response: missing campaign or quests array." },
        { status: 502 }
      );
    }

    // ── Post-process: clamp XP, enforce status rules, sort by order_index ──────
    const validQuestTypes: QuestType[] = ["assignment", "exam", "reading", "project", "quiz"];

    const processedQuests: ParsedQuest[] = parsed.quests
      .filter((q) => q && typeof q.title === "string")
      .map((q, idx) => {
        const questType: QuestType = validQuestTypes.includes(q.quest_type)
          ? q.quest_type
          : "assignment";

        return {
          title: q.title?.slice(0, 80) ?? `Quest ${idx + 1}`,
          quest_type: questType,
          description: q.description?.slice(0, 500) ?? "",
          due_date: q.due_date ?? null,
          xp_reward: clampXP(q.xp_reward ?? 100, questType),
          status: (q.order_index === 0 ? "available" : "locked") as QuestStatus,
          order_index: typeof q.order_index === "number" ? q.order_index : idx,
        };
      })
      .sort((a, b) => a.order_index - b.order_index);

    // ── Build final response ────────────────────────────────────────────────────
    const response: ParseSyllabusResponse = {
      campaign: {
        course_name: parsed.campaign.course_name?.slice(0, 120) ?? "Unnamed Course",
        course_code: parsed.campaign.course_code?.slice(0, 20) ?? "",
        description: parsed.campaign.description?.slice(0, 400) ?? "",
      },
      quests: processedQuests,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (err: unknown) {
    console.error("[parse-syllabus] Unhandled error:", err);

    // Surface OpenAI API errors clearly
    if (err instanceof OpenAI.APIError) {
      return NextResponse.json(
        { error: `OpenAI API error: ${err.message}`, code: err.code },
        { status: err.status ?? 500 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
