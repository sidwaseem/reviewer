// @ts-ignore
const pdf = require("pdf-parse");
import mammoth from "mammoth";

/**
 * Extract text from PDF buffer
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const data = await pdf(buffer);
  return data.text;
}

/**
 * Extract text from DOCX buffer
 */
export async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

/**
 * Extract text from uploaded file based on MIME type
 */
export async function extractText(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  switch (file.type) {
    case "application/pdf":
      return extractTextFromPdf(buffer);

    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return extractTextFromDocx(buffer);

    case "text/plain":
      return buffer.toString("utf-8");

    default:
      throw new Error(
        `Unsupported file type: ${file.type}. Please upload PDF, DOCX, or TXT.`,
      );
  }
}
