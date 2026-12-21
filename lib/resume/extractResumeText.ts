const MAX_CHARS = 12_000;

export type ExtractResumeResult = {
  text: string;
  /** Set when the file was accepted but text could not be extracted (e.g. scanned PDF). */
  warning: string | null;
};

export async function extractResumeText(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const result = await extractResumeTextResult(buffer, filename, mimeType, {
    strict: true,
  });
  if (result.warning) {
    throw new Error(result.warning);
  }
  return result.text;
}

/**
 * Extract text for matching. For PDFs, `strict: false` returns empty text + warning instead of throwing
 * so the raw PDF can still be stored for Auto Apply.
 */
export async function extractResumeTextResult(
  buffer: Buffer,
  filename: string,
  mimeType: string,
  options: { strict: boolean }
): Promise<ExtractResumeResult> {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (mime.includes("text/plain") || lower.endsWith(".txt")) {
    return { text: trimResumeText(buffer.toString("utf8")), warning: null };
  }

  if (mime.includes("pdf") || lower.endsWith(".pdf")) {
    return extractPdfText(buffer, options.strict);
  }

  const message = "Upload a PDF or TXT resume (max 2 MB).";
  if (options.strict) throw new Error(message);
  return { text: "", warning: message };
}

async function extractPdfText(buffer: Buffer, strict: boolean): Promise<ExtractResumeResult> {
  try {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    await parser.destroy();
    const text = (parsed.text ?? "").replace(/\0/g, " ").replace(/\s+/g, " ").trim();
    if (text.length < 20) {
      const message =
        "This PDF has little or no selectable text (often a scan or image export). Auto Apply can still use the file; re-save as a text-based PDF or upload TXT for better matching.";
      if (strict) throw new Error(message);
      return { text: "", warning: message };
    }
    return { text: trimResumeText(text), warning: null };
  } catch (err) {
    if (err instanceof Error && err.message.includes("selectable text")) {
      if (strict) throw err;
      return { text: "", warning: err.message };
    }
    const message =
      "We saved your PDF for Auto Apply, but could not read its text for matching. Try exporting a text-based PDF from Word/Google Docs, or upload a .txt copy for keyword matching.";
    if (strict) throw new Error("Could not read this PDF. Try a .txt export or paste your resume text.");
    return { text: "", warning: message };
  }
}

function trimResumeText(raw: string): string {
  const text = raw.replace(/\0/g, " ").replace(/\s+/g, " ").trim();
  if (!text) {
    throw new Error("No text found in the file.");
  }
  return text.slice(0, MAX_CHARS);
}