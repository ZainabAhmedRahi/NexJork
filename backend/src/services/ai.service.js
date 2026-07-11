const pdfParse = require("pdf-parse");
const logger = require("../config/logger");

// ─── Groq — free-tier LLM API (OpenAI-compatible) ──────────────
// Sign up at https://console.groq.com (no card required) and set
// GROQ_API_KEY in .env. Model list: https://console.groq.com/docs/models
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

class AIServiceError extends Error {
  constructor(message, statusCode = 502) {
    super(message);
    this.statusCode = statusCode;
  }
}

// ─── Extract plain text from a resume PDF buffer ───────────────
async function extractResumeText(pdfBuffer) {
  try {
    const parsed = await pdfParse(pdfBuffer);
    const text = (parsed.text || "").trim();
    if (!text) {
      throw new AIServiceError("Couldn't read any text from that resume PDF.", 400);
    }
    // Cap length so we stay well within the model's context window and
    // keep token usage (and latency) predictable.
    return text.slice(0, 12000);
  } catch (error) {
    if (error instanceof AIServiceError) throw error;
    logger.error("Resume PDF parse failed", { message: error.message });
    throw new AIServiceError("Couldn't parse that resume PDF.", 400);
  }
}

// ─── Low-level Groq chat call, expects the model to return JSON ─
async function callGroqJSON(systemPrompt, userPrompt) {
  if (!process.env.GROQ_API_KEY) {
    throw new AIServiceError(
      "AI features aren't configured on this server (missing GROQ_API_KEY).",
      503
    );
  }

  let response;
  try {
    response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.3,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });
  } catch (error) {
    logger.error("Groq request failed", { message: error.message });
    throw new AIServiceError("AI service is unreachable right now.", 502);
  }

  if (response.status === 429) {
    throw new AIServiceError(
      "AI service is rate-limited right now — please try again in a minute.",
      429
    );
  }

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    logger.error("Groq API error", { status: response.status, body });
    throw new AIServiceError("AI service returned an error.", 502);
  }

  const data = await response.json();
  const raw = data?.choices?.[0]?.message?.content;
  if (!raw) throw new AIServiceError("AI service returned an empty response.", 502);

  try {
    return JSON.parse(raw);
  } catch (error) {
    logger.error("Failed to parse Groq JSON output", { raw });
    throw new AIServiceError("AI service returned an unexpected format.", 502);
  }
}

// ─── Feature 1: Resume ↔ Job match score ────────────────────────
async function getJobMatchInsights({ resumeText, job }) {
  const systemPrompt =
    "You are an impartial technical recruiter assistant. You compare a candidate's " +
    "resume against a single job posting and return ONLY a JSON object, no prose. " +
    "Be honest and specific — do not inflate scores. " +
    'Schema: {"matchScore": number (0-100), "verdict": string (max 12 words), ' +
    '"strengths": string[] (max 4 items, each max 15 words), ' +
    '"gaps": string[] (max 4 items, each max 15 words), ' +
    '"suggestions": string[] (max 4 items, each max 20 words, actionable)}';

  const jobSummary = [
    `Title: ${job.title}`,
    job.company?.name ? `Company: ${job.company.name}` : null,
    `Type: ${job.type || "n/a"} | Work mode: ${job.workMode || "n/a"} | Level: ${job.experienceLevel || "n/a"}`,
    job.skills?.length ? `Required skills: ${job.skills.join(", ")}` : null,
    `Description: ${(job.description || "").slice(0, 3000)}`,
    job.requirements ? `Requirements: ${job.requirements.slice(0, 2000)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const userPrompt = `JOB POSTING:\n${jobSummary}\n\nCANDIDATE RESUME:\n${resumeText}`;

  return callGroqJSON(systemPrompt, userPrompt);
}

// ─── Feature 2: General resume feedback (no specific job) ───────
async function getResumeFeedback({ resumeText }) {
  const systemPrompt =
    "You are an expert resume coach. Review the resume text and return ONLY a JSON " +
    "object, no prose. Be constructive but honest. " +
    'Schema: {"overallScore": number (0-100), "summary": string (max 25 words), ' +
    '"strengths": string[] (max 4 items, each max 15 words), ' +
    '"weaknesses": string[] (max 4 items, each max 15 words), ' +
    '"suggestions": string[] (max 5 items, each max 20 words, concrete and actionable), ' +
    '"missingKeywords": string[] (max 6 items — common industry/skill keywords that seem absent)}';

  const userPrompt = `RESUME:\n${resumeText}`;

  return callGroqJSON(systemPrompt, userPrompt);
}

module.exports = {
  AIServiceError,
  extractResumeText,
  getJobMatchInsights,
  getResumeFeedback,
};
