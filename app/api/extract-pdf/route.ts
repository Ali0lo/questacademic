import { NextRequest, NextResponse } from "next/server";
// pdf-parse is a CommonJS module — import via require for Next.js compat
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse");

export const runtime = "nodejs"; // required for Buffer + pdf-parse

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";

    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data with a 'file' field." },
        { status: 415 }
      );
    }

    const form = await req.formData();
    const file = form.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded. Include a PDF as the 'file' field." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.` },
        { status: 413 }
      );
    }

    // Convert File → Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract text from PDF
    const data = await pdfParse(buffer, {
      // Limit pages to prevent runaway extraction on massive PDFs
      max: 30,
    });

    const extractedText = data.text?.trim() ?? "";

    if (!extractedText || extractedText.length < 50) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this PDF. The file may be scanned/image-based. Please paste the syllabus text manually.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        text: extractedText,
        pages: data.numpages,
        char_count: extractedText.length,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("[extract-pdf] Error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `PDF extraction failed: ${message}` },
      { status: 500 }
    );
  }
}
