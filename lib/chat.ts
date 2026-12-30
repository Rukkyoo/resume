import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText } from "ai";
import { hasKeyword, JobKeyword, parseKeywords } from "@/lib/keywords";

const googleProvider = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

export interface AIRecommendation {
  id: string;
  category: string;
  text: string;
  type: 'strength' | 'improvement' | 'keyword';
}

export interface AIAnalysisResult {
  score: number;
  analysis: string;
  recommendations: AIRecommendation[];
  keywords: JobKeyword[];
  // Empty when the job description does not name them.
  company: string;
  jobTitle: string;
  isVerified: boolean;
}

const MODELS = ["gemini-3.5-flash", "gemini-flash-latest"];

// Reads the JSON object in a model's reply, ignoring any text or code fences around it.
export function parseJsonReply(responseText: string): Record<string, unknown> {
  const start = responseText.indexOf('{');
  const end = responseText.lastIndexOf('}');
  if (start === -1 || end < start) throw new Error('AI reply contained no JSON');
  return JSON.parse(responseText.slice(start, end + 1));
}

// Asks each model in turn until one gives a reply that `parse` accepts.
export async function generateFromModels<T>(prompt: string, parse: (text: string) => T): Promise<T> {
  for (const model of MODELS) {
    try {
      const { text } = await generateText({
        model: googleProvider(model),
        prompt,
        // The next model is the retry; repeating a request only burns quota and keeps the user waiting.
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(60_000),
      });
      return parse(text);
    } catch (err) {
      console.warn(`[lib/chat] ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }
  throw new Error('The AI service could not complete the analysis. Please try again.');
}

function readName(value: unknown): string {
  return typeof value === 'string' && value.trim().length <= 200 ? value.trim() : '';
}

// Parses the model's reply. Throws instead of inventing a score when the reply is unusable.
export function parseAnalysis(responseText: string): Omit<AIAnalysisResult, 'isVerified'> {
  const json = parseJsonReply(responseText);
  const score = typeof json.score === 'string' ? parseFloat(json.score) : json.score;
  if (typeof score !== 'number' || !Number.isFinite(score)) throw new Error('AI reply had no score');
  if (typeof json.analysis !== 'string' || !json.analysis) throw new Error('AI reply had no analysis');

  const recommendations: Partial<AIRecommendation>[] = Array.isArray(json.recommendations)
    ? json.recommendations
    : [];

  return {
    score: Math.round(Math.min(100, Math.max(0, score))),
    analysis: json.analysis,
    keywords: parseKeywords(json.keywords),
    company: readName(json.company),
    jobTitle: readName(json.jobTitle),
    recommendations: recommendations.map((rec, index) => ({
      id: String(index + 1),
      category: String(rec.category || 'General'),
      text: String(rec.text || ''),
      type: rec.type === 'strength' || rec.type === 'keyword' ? rec.type : 'improvement',
    })),
  };
}

export async function analyzeCVAndJob(
  cvText: string,
  jobDescription: string,
  isUserLoggedIn: boolean
): Promise<AIAnalysisResult> {
  const systemPrompt = `You are an expert ATS & CV reviewer and career advisor.
Analyze the provided candidate CV text against the target job description.

Candidate CV Text:
${cvText || 'No CV text provided.'}

Target Job Description:
${jobDescription || 'No job description provided.'}

Respond in strictly valid JSON format with this structure:
{
  "score": <whole number 0-100 for how well the CV matches the job>,
  "analysis": "<Comprehensive analysis in markdown format with headings: ## Overall Alignment, ## Strengths, ## Areas for Improvement, ## Tailored Bullet Point Suggestions>",
  "recommendations": [
    {
      "id": "1",
      "category": "<Category name e.g. Keywords, Quantifiable Metrics, Technical Skills, Layout>",
      "text": "<Concise, actionable advice>",
      "type": "<one of 'strength', 'improvement', or 'keyword'>"
    }
  ],
  "keywords": [
    { "term": "<term as written in the job description>", "aliases": ["<other common spelling or abbreviation>"] }
  ],
  "company": "<name of the hiring company>",
  "jobTitle": "<title of the job>"
}
For "company" and "jobTitle", copy the wording from the job description. Use "" if it is not stated; never guess.
For "keywords", list up to 20 of the most important skills, tools, methods and named qualifications an employer would search for.
Leave out job titles, years of experience, team sizes and whole phrases about duties, because a word search cannot check them.
Copy each term exactly from the job description, 1 to 4 words each, whether or not the CV has it. Skip generic words such as "team" or "motivated".
Give aliases only for the same thing (for example "JS" for "JavaScript"), never for related skills or everyday words such as "Next" for "Next.js".
Score honestly across the full 0-100 range:
- 0-20: unrelated background, or a mandatory qualification is missing
- 21-50: some transferable skills, but most requirements are not met
- 51-75: meets many requirements, with clear gaps
- 76-100: meets most or all requirements
Only credit skills and experience that appear in the CV text.
When writing in English, always spell the word "résumé" with its accents.
Do not add markdown code blocks like \`\`\`json. Return pure JSON text.`;

  const { score, analysis, recommendations, keywords, company, jobTitle } = await generateFromModels(systemPrompt, parseAnalysis);

  if (isUserLoggedIn) {
    return {
      score,
      analysis,
      recommendations,
      // Drop any term the AI made up instead of copying from the job description.
      keywords: keywords.filter((keyword) => hasKeyword(jobDescription, keyword)),
      company: jobDescription.toLowerCase().includes(company.toLowerCase()) ? company : '',
      jobTitle,
      isVerified: true,
    };
  } else {
    // Unverified user: return snippet only (1 recommendation, preview analysis)
    return {
      score,
      analysis: analysis.length > 220 ? analysis.slice(0, 220) + "..." : analysis,
      recommendations: recommendations.slice(0, 1),
      keywords: [],
      company: '',
      jobTitle: '',
      isVerified: false,
    };
  }
}

export default async function handler(req: Request) {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const body = await req.json();
    const cvText = body.cvData?.content || body.cvText || "";
    const jobDescription = body.jobData?.description || body.jobDescription || "";
    const isUserLoggedIn = body.isUserLoggedIn ?? false;

    const data = await analyzeCVAndJob(cvText, jobDescription, isUserLoggedIn);
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("[lib/chat] Edge handler error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal Server Error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}