/**
 * AI Academic Copilot — Core Engine (v2)
 * 
 * Orchestrates: LLM knowledge + web search → syllabus extraction → parsing → roadmap → topic expansion
 * Uses Groq LLM (llama-3.3-70b) as PRIMARY source for syllabus data.
 * Uses Google Custom Search / Tavily / SerpAPI for supplementary web resources.
 */

import type {
  SearchResult,
  ParsedSyllabus,
  StudyRoadmap,
  RoadmapUnit,
  RoadmapTopic,
  TopicExpansion,
  WebResource,
  ScheduleBlock,
} from "./copilot-types";
import { groqKeyManager } from "./groq-key-manager";
import { GROQ_MODEL } from "./config";
import { supabase } from "./supabase";
import { getUserProfile, updateUserProfile } from "./user-profile-json";
import { saveUserInsights } from "./dashboard-store";


// ============================================================================
// Configuration
// ============================================================================

const SEARCH_TIMEOUT = 15000;
const LLM_TIMEOUT = 90000; // Increased for complex syllabus generation

function getGroqKey(): string | null {
  return process.env.GROQ_API_KEY || null;
}

function getTavilyKey(): string | null {
  return process.env.TAVILY_API_KEY || null;
}

function getSerpApiKey(): string | null {
  return process.env.SERPAPI_KEY || null;
}

function getGoogleSearchKey(): string | null {
  return process.env.Google_Custom_Search_key || null;
}

function getGoogleSearchCX(): string | null {
  return process.env.GOOGLE_SEARCH_CX || null;
}

// ============================================================================
// 1. Web Search — Tavily (primary) / SerpAPI (fallback)
// ============================================================================

export async function searchWeb(query: string, maxResults = 10): Promise<SearchResult[]> {
  const googleKey = getGoogleSearchKey();
  const googleCX = getGoogleSearchCX();
  if (googleKey && googleCX) {
    try {
      return await searchWithGoogle(query, googleKey, googleCX, maxResults);
    } catch (e) {
      console.warn("[Copilot] Google search failed, trying Tavily fallback:", e);
    }
  }

  const tavilyKey = getTavilyKey();
  if (tavilyKey) {
    try {
      return await searchWithTavily(query, tavilyKey, maxResults);
    } catch (e) {
      console.warn("[Copilot] Tavily search failed, trying SerpAPI fallback:", e);
    }
  }

  const serpKey = getSerpApiKey();
  if (serpKey) {
    try {
      return await searchWithSerpApi(query, serpKey, maxResults);
    } catch (e) {
      console.warn("[Copilot] SerpAPI search also failed:", e);
    }
  }

  console.warn("[Copilot] No search API available or all failed. Using LLM knowledge only.");
  return [];
}

async function searchWithTavily(
  query: string,
  apiKey: string,
  maxResults: number
): Promise<SearchResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT);

  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "advanced",
        max_results: maxResults,
        include_raw_content: true,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`Tavily error ${res.status}: ${err.message || res.statusText}`);
    }

    const data = await res.json();
    return (data.results || []).map((r: { title?: string; url?: string; content?: string; raw_content?: string }) => ({
      title: r.title || "",
      url: r.url || "",
      snippet: r.content || r.raw_content?.slice(0, 500) || "",
      source: "tavily" as const,
    }));
  } finally {
    clearTimeout(timeout);
  }
}

async function searchWithSerpApi(
  query: string,
  apiKey: string,
  maxResults: number
): Promise<SearchResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT);

  try {
    const params = new URLSearchParams({
      q: query,
      api_key: apiKey,
      engine: "google",
      num: String(maxResults),
    });

    const res = await fetch(`https://serpapi.com/search?${params}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`SerpAPI error: ${res.statusText}`);

    const data = await res.json();
    return (data.organic_results || []).map((r: { title?: string; link?: string; snippet?: string }) => ({
      title: r.title || "",
      url: r.link || "",
      snippet: r.snippet || "",
      source: "serpapi" as const,
    }));
  } finally {
    clearTimeout(timeout);
  }
}

async function searchWithGoogle(
  query: string,
  apiKey: string,
  cx: string | null,
  maxResults: number
): Promise<SearchResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT);

  try {
    const params = new URLSearchParams({
      q: query,
      key: apiKey,
      num: String(Math.min(maxResults, 10)),
    });
    if (cx) params.set("cx", cx);

    const res = await fetch(
      `https://www.googleapis.com/customsearch/v1?${params}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(`Google Search error ${res.status}: ${err.error?.message || res.statusText}`);
    }

    const data = await res.json();
    return (data.items || []).map((r: any) => ({
      title: r.title || "",
      url: r.link || "",
      snippet: r.snippet || "",
      source: "google" as const,
    }));
  } finally {
    clearTimeout(timeout);
  }
}

// ============================================================================
// 2. Syllabus Search — Multi-strategy search with better queries
// ============================================================================

/** Parse user query like "TOC, Semester 6, your university" into structured parts */
function parseQueryParts(query: string): {
  subject: string;
  semester: string;
  university: string;
  raw: string;
} {
  const parts = query.split(/[,;]+/).map((p) => p.trim()).filter(Boolean);

  // Try to identify each part
  let subject = "";
  let semester = "";
  let university = "";

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (/sem(ester)?\s*\d+/i.test(lower) || /\d+\s*(st|nd|rd|th)\s*sem/i.test(lower)) {
      semester = part;
    } else if (
      /\b(university|univ\.?|institute|iit|nit|mu|sppu|vtu|aktu|jntu|rgpv|btu|anna|calicut|kerala|makaut|cusat|wbut|gtu|du|bhu|pu)\b/i.test(lower)
    ) {
      university = part;
    } else {
      // Likely the subject name — expand common abbreviations
      if (!subject) {
        subject = expandSubjectAbbreviation(part);
      } else if (!university) {
        university = part;
      }
    }
  }

  // If only one part, treat the whole thing as the subject
  if (!subject && parts.length === 1) {
    subject = expandSubjectAbbreviation(parts[0]);
  }

  return { subject: subject || query, semester, university, raw: query };
}

/** Expand common academic abbreviations to full names */
function expandSubjectAbbreviation(abbr: string): string {
  const map: Record<string, string> = {
    "toc": "Theory of Computation",
    "os": "Operating Systems",
    "dbms": "Database Management Systems",
    "cn": "Computer Networks",
    "daa": "Design and Analysis of Algorithms",
    "ds": "Data Structures",
    "oops": "Object Oriented Programming",
    "oop": "Object Oriented Programming",
    "se": "Software Engineering",
    "cd": "Compiler Design",
    "coa": "Computer Organization and Architecture",
    "co": "Computer Organization",
    "ai": "Artificial Intelligence",
    "ml": "Machine Learning",
    "dl": "Deep Learning",
    "dsa": "Data Structures and Algorithms",
    "de": "Digital Electronics",
    "dm": "Discrete Mathematics",
    "flat": "Formal Languages and Automata Theory",
    "mp": "Microprocessor",
    "sp": "System Programming",
    "wt": "Web Technology",
    "cc": "Cloud Computing",
    "is": "Information Security",
    "iot": "Internet of Things",
    "big data": "Big Data Analytics",
    "ip": "Image Processing",
    "nlp": "Natural Language Processing",
    "cg": "Computer Graphics",
    "ada": "Analysis and Design of Algorithms",
    "gt": "Graph Theory",
    "ns": "Network Security",
    "es": "Embedded Systems",
    "spm": "Software Project Management",
    "stqa": "Software Testing and Quality Assurance",
    "mad": "Mobile Application Development",
    "hci": "Human Computer Interaction",
  };
  const lower = abbr.toLowerCase().trim();
  return map[lower] || abbr;
}

export async function searchSyllabus(query: string): Promise<{
  results: SearchResult[];
  syllabusUrl: string | null;
  rawText: string | null;
  parsedQuery: ReturnType<typeof parseQueryParts>;
}> {
  const parsedQuery = parseQueryParts(query);

  // Build multiple targeted search queries for better coverage
  const queries = [
    `${parsedQuery.university} ${parsedQuery.subject} ${parsedQuery.semester} syllabus units topics`,
    `${parsedQuery.university} ${parsedQuery.subject} syllabus detailed topics subtopics`,
    `${parsedQuery.subject} ${parsedQuery.semester} ${parsedQuery.university} course outline curriculum`,
  ].filter((q) => q.trim().length > 10);

  let allResults: SearchResult[] = [];

  for (const q of queries) {
    try {
      const results = await searchWeb(q, 5);
      allResults.push(...results);
    } catch (e) {
      console.warn(`[Copilot] Search query failed: "${q}"`, e);
    }
  }

  // Deduplicate by URL
  const seen = new Set<string>();
  allResults = allResults.filter((r) => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });

  // Identify the best syllabus URL
  const syllabusResult = allResults.find(
    (r) =>
      r.url.includes(".pdf") ||
      r.title.toLowerCase().includes("syllabus") ||
      r.snippet.toLowerCase().includes("syllabus") ||
      r.url.includes("syllabus")
  ) || allResults[0];

  const rawText = allResults
    .filter((r) => r.snippet.length > 50)
    .map((r) => `[${r.title}]\n${r.snippet}`)
    .join("\n\n---\n\n");

  return {
    results: allResults,
    syllabusUrl: syllabusResult?.url || null,
    rawText: rawText || null,
    parsedQuery,
  };
}

// ============================================================================
// 3. Syllabus Parser — LLM Knowledge-First + Web-Enhanced Extraction
// ============================================================================

/**
 * PRIMARY approach: Use the LLM's extensive training data to generate
 * an accurate syllabus. Most university syllabi (e.g. major technical universities, 
 * state colleges, etc.) are well-documented in LLM training data.
 * Web search results are used as supplementary context for accuracy.
 */
export async function parseSyllabus(
  query: string,
  rawText: string,
  searchResults: SearchResult[],
  parsedQuery?: { subject: string; semester: string; university: string }
): Promise<ParsedSyllabus> {
  const pq = parsedQuery || parseQueryParts(query);

  // Build web context if available (supplementary, not primary)
  const webContext = searchResults.length > 0
    ? searchResults
      .slice(0, 10)
      .map((r) => `Source: ${r.url}\nTitle: ${r.title}\nContent: ${r.snippet}`)
      .join("\n---\n")
    : "";

  const systemPrompt = `You are an expert academic syllabus specialist with comprehensive knowledge of university curricula across India and worldwide.

YOUR PRIMARY TASK: Generate the EXACT, ACCURATE, and COMPLETE syllabus for the requested subject, university, and semester.

CRITICAL RULES:
1. Use your training knowledge as the PRIMARY source — you know the standard syllabi of major universities across India and worldwide.
2. If web search results are provided, use them to VERIFY and SUPPLEMENT your knowledge — but do NOT limit yourself to just what's in the search snippets
3. Generate ALL units (typically 5-8 units for Indian university subjects) with COMPLETE topics and subtopics
4. Each unit MUST have 3-8 specific topics with 2-5 subtopics each
5. Use the OFFICIAL unit titles and topic names as used in the actual university syllabus
6. Include subject codes if you know them (e.g., 3160714 for your subject)
7. If you're not 100% sure about the exact syllabus for that specific university, use the STANDARD curriculum for that subject that's common across Indian technical universities
8. NEVER return empty units or placeholder topics — always provide substantive content
9. Return ONLY valid JSON, no markdown fences, no explanation text`;

  const userPrompt = `Generate the COMPLETE and ACCURATE syllabus for:

Subject: ${pq.subject}
University: ${pq.university || "Standard Engineering Curriculum"}
Semester: ${pq.semester || "Not specified"}

${webContext ? `\nWeb search context (use to verify/supplement your knowledge):\n${webContext}` : ""}
${rawText ? `\nAdditional raw text:\n${rawText.slice(0, 3000)}` : ""}

Return JSON in this EXACT format — every unit MUST have real topics:
{
  "subject": "Full Subject Name",
  "subjectCode": "code or null",
  "university": "Full University Name",
  "semester": "Semester X",
  "units": [
    {
      "id": "unit-1",
      "unitNumber": 1,
      "title": "Official Unit Title",
      "topics": [
        {
          "id": "unit-1-topic-1",
          "name": "Specific Topic Name",
          "subtopics": [
            { "name": "Subtopic Name", "description": "1-2 sentence description of what this covers" }
          ]
        }
      ]
    }
  ],
  "totalTopics": <count all topics across all units>
}

IMPORTANT: Generate 5-8 units minimum. Each unit must have 3-8 real topics. This is for academic study — completeness matters.`;

  const json = await callGroqJSON(systemPrompt, userPrompt, validateSyllabus);

  // Validate and return
  if (!json.units || !Array.isArray(json.units) || json.units.length === 0) {
    throw new Error("LLM did not return valid syllabus structure");
  }

  // Ensure IDs and counts are correct
  let topicCount = 0;
  json.units.forEach((unit: any, ui: number) => {
    unit.id = unit.id || `unit-${ui + 1}`;
    unit.unitNumber = unit.unitNumber || ui + 1;
    if (!unit.topics || !Array.isArray(unit.topics)) unit.topics = [];
    unit.topics.forEach((topic: any, ti: number) => {
      topic.id = topic.id || `unit-${ui + 1}-topic-${ti + 1}`;
      if (!topic.subtopics) topic.subtopics = [];
      topicCount++;
    });
  });

  // Sanity check: if too few topics, the generation was poor
  if (topicCount < 5) {
    console.warn(`[Copilot] Only ${topicCount} topics found — attempting enhanced generation`);
    // Try once more with a more forceful prompt
    return await generateSyllabusFromKnowledge(pq.subject, pq.university, pq.semester);
  }

  return {
    subject: json.subject || pq.subject,
    subjectCode: json.subjectCode || null,
    university: json.university || pq.university || "Unknown",
    semester: json.semester || pq.semester || "Unknown",
    units: json.units,
    totalTopics: topicCount,
    rawSource: rawText?.slice(0, 1000) || undefined,
  } as ParsedSyllabus;
}

/**
 * Fallback: Generate syllabus purely from LLM knowledge.
 * This is used when web search returns nothing useful.
 */
async function generateSyllabusFromKnowledge(
  subject: string,
  university: string,
  semester: string
): Promise<ParsedSyllabus> {
  const systemPrompt = `You are a university curriculum expert. You have extensive knowledge of engineering and science syllabi from Indian universities and worldwide.

Generate a DETAILED and ACCURATE syllabus. This will be used by students to study, so accuracy is critical.

RULES:
- Generate 5-8 units with 4-7 topics each
- Each topic must have 2-5 subtopics with descriptions
- Use standard academic terminology
- If you know the exact syllabus for the given university, use it
- If not, use the most common/standard version of this subject's curriculum
- Return ONLY valid JSON`;

  const userPrompt = `Generate the complete syllabus:
Subject: ${subject}
University: ${university || "Standard Engineering Curriculum"}
Semester: ${semester || "Standard"}

JSON format:
{
  "subject": "Full Name",
  "subjectCode": "code or null",
  "university": "name",
  "semester": "Semester X",
  "units": [
    {
      "id": "unit-1",
      "unitNumber": 1,
      "title": "Unit Title",
      "topics": [
        {
          "id": "unit-1-topic-1",
          "name": "Topic Name",
          "subtopics": [
            { "name": "Subtopic", "description": "Brief description" }
          ]
        }
      ]
    }
  ],
  "totalTopics": <number>
}`;

  const json = await callGroqJSON(systemPrompt, userPrompt, validateSyllabus);

  let topicCount = 0;
  (json.units || []).forEach((unit: any, ui: number) => {
    unit.id = unit.id || `unit-${ui + 1}`;
    unit.unitNumber = unit.unitNumber || ui + 1;
    if (!unit.topics) unit.topics = [];
    unit.topics.forEach((topic: any, ti: number) => {
      topic.id = topic.id || `unit-${ui + 1}-topic-${ti + 1}`;
      if (!topic.subtopics) topic.subtopics = [];
      topicCount++;
    });
  });

  return {
    subject: json.subject || subject,
    subjectCode: json.subjectCode || null,
    university: json.university || university || "Unknown",
    semester: json.semester || semester || "Unknown",
    units: json.units || [],
    totalTopics: topicCount,
  } as ParsedSyllabus;
}

// ============================================================================
// 4. Roadmap Generator — Deterministic study plan from parsed syllabus
// ============================================================================

export async function generateRoadmap(
  syllabus: ParsedSyllabus
): Promise<StudyRoadmap> {
  const systemPrompt = `You are a study planning expert. Given a parsed university syllabus, generate a structured study roadmap.

RULES:
- Assign difficulty (easy/medium/hard) to each topic based on typical student experience
- Identify prerequisite topics by their IDs
- Estimate study time in minutes (15–120 per topic)
- Suggest a recommended learning order (number)
- Create a revision strategy
- Create a suggested daily schedule (assume 2-3 hours/day over 2-4 weeks)
- Return ONLY valid JSON, no markdown fences`;

  const userPrompt = `Generate a study roadmap for this syllabus:

Subject: ${syllabus.subject}
University: ${syllabus.university}
Semester: ${syllabus.semester}
Total Topics: ${syllabus.totalTopics}

Units:
${JSON.stringify(syllabus.units, null, 2)}

Return JSON:
{
  "units": [
    {
      "id": "unit-1",
      "unitNumber": 1,
      "title": "...",
      "topics": [
        {
          "id": "unit-1-topic-1",
          "unitId": "unit-1",
          "name": "...",
          "subtopics": [...],
          "difficulty": "easy|medium|hard",
          "prerequisites": [],
          "estimatedMinutes": 45,
          "recommendedOrder": 1,
          "status": "not-started",
          "revisionNotes": "..."
        }
      ],
      "totalEstimatedMinutes": 180
    }
  ],
  "totalEstimatedHours": 20,
  "revisionStrategy": "...",
  "suggestedSchedule": [
    {
      "day": 1,
      "label": "Day 1 — Foundations",
      "topicIds": ["unit-1-topic-1"],
      "type": "study",
      "estimatedMinutes": 120
    }
  ]
}`;

  const json = await callGroqJSON(systemPrompt, userPrompt, validateRoadmap);

  // Validate
  if (!json.units || !Array.isArray(json.units)) {
    throw new Error("LLM did not return valid roadmap structure");
  }

  // Calculate totals if missing
  const units: RoadmapUnit[] = json.units.map((u: any) => {
    const topics: RoadmapTopic[] = (u.topics || []).map((t: any) => ({
      id: t.id,
      unitId: t.unitId || u.id,
      name: t.name,
      subtopics: t.subtopics || [],
      difficulty: t.difficulty || "medium",
      prerequisites: t.prerequisites || [],
      estimatedMinutes: t.estimatedMinutes || 45,
      recommendedOrder: t.recommendedOrder || 0,
      status: "not-started" as const,
      revisionNotes: t.revisionNotes || "",
    }));

    return {
      id: u.id,
      unitNumber: u.unitNumber,
      title: u.title,
      topics,
      totalEstimatedMinutes:
        u.totalEstimatedMinutes ||
        topics.reduce((sum: number, t: RoadmapTopic) => sum + t.estimatedMinutes, 0),
    };
  });

  const totalMinutes = units.reduce((s, u) => s + u.totalEstimatedMinutes, 0);

  return {
    subject: syllabus.subject,
    university: syllabus.university,
    semester: syllabus.semester,
    units,
    totalEstimatedHours: json.totalEstimatedHours || Math.round(totalMinutes / 60),
    revisionStrategy:
      json.revisionStrategy ||
      "Review each unit after completion. Do a full revision 3 days before the exam.",
    suggestedSchedule: (json.suggestedSchedule || []) as ScheduleBlock[],
  };
}

// ============================================================================
// 5. Topic Expansion — LLM Knowledge + Optional Web Resources
// ============================================================================

export async function expandTopic(
  topic: RoadmapTopic,
  subject: string,
  university: string
): Promise<TopicExpansion> {
  // Step 1: Try to search for web resources (non-blocking — failure is OK)
  let articles: WebResource[] = [];
  let youtubeResources: WebResource[] = [];
  let academicReferences: WebResource[] = [];

  try {
    const [articleResults, youtubeResults, academicResults] = await Promise.allSettled([
      searchWeb(`${topic.name} ${subject} explained tutorial`, 5),
      searchWeb(`${topic.name} ${subject} site:youtube.com tutorial`, 5),
      searchWeb(`${topic.name} ${subject} study material notes pdf`, 5),
    ]);

    if (articleResults.status === "fulfilled") {
      articles = articleResults.value
        .filter((r) => r.url && !r.url.includes("youtube.com"))
        .slice(0, 5)
        .map((r) => ({
          title: r.title,
          url: r.url,
          snippet: r.snippet.slice(0, 200),
          type: "article" as const,
          verified: true,
        }));
    }

    if (youtubeResults.status === "fulfilled") {
      youtubeResources = youtubeResults.value
        .filter((r) => r.url.includes("youtube.com") || r.url.includes("youtu.be"))
        .slice(0, 3)
        .map((r) => ({
          title: r.title,
          url: r.url,
          snippet: r.snippet.slice(0, 200),
          type: r.url.includes("playlist") ? ("playlist" as const) : ("video" as const),
          verified: true,
        }));
    }

    if (academicResults.status === "fulfilled") {
      academicReferences = academicResults.value
        .filter((r) => r.url && !r.url.includes("youtube.com"))
        .slice(0, 3)
        .map((r) => ({
          title: r.title,
          url: r.url,
          snippet: r.snippet.slice(0, 200),
          type: "academic" as const,
          verified: true,
        }));
    }
  } catch (e) {
    console.warn("[Copilot] Web search for topic expansion failed — using LLM knowledge only:", e);
  }

  // Step 2: Build resource context for LLM (if any found)
  const resourceContext = [
    ...articles.map((a) => `Article: ${a.title}\n${a.snippet}`),
    ...youtubeResources.map((y) => `Video: ${y.title}\n${y.snippet}`),
    ...academicReferences.map((a) => `Reference: ${a.title}\n${a.snippet}`),
  ].join("\n---\n");

  // Step 3: Generate deep explanation using LLM
  const systemPrompt = `You are an expert academic tutor with deep knowledge of ${subject}. Generate a comprehensive, accurate, and detailed topic explanation.

RULES:
- Provide a thorough concept overview (3-5 paragraphs minimum)
- Include mathematical explanations with formulas if the topic involves math
- Give 2-4 concrete, detailed examples
- Describe how this topic appears in university exams for ${university || "Indian engineering universities"}
- If web resources were found, reference them. If not, still provide a complete explanation from your knowledge
- Use LaTeX notation for math formulas (e.g., \\(formula\\))
- Be accurate — students will use this to study for exams
- Return ONLY valid JSON, no markdown fences`;

  const userPrompt = `Generate a comprehensive explanation for:

Topic: ${topic.name}
Subject: ${subject}
University: ${university || "Indian Engineering University"}
Subtopics to cover: ${topic.subtopics.map((s) => s.name).join(", ") || "Cover all key aspects"}

${resourceContext ? `\nWeb resources found (reference these):\n${resourceContext}` : "\nNo web resources available — generate entirely from your knowledge."}

Return JSON:
{
  "conceptOverview": "Detailed multi-paragraph explanation covering all subtopics...",
  "mathematicalExplanation": "Formulas, derivations, proofs if applicable, or null",
  "examples": ["Detailed Example 1...", "Detailed Example 2...", "Example 3..."],
  "pastYearPatterns": "How this topic appears in exams — common question types, marks allocation, important theorems/proofs to know..."
}`;

  const json = await callGroqJSON(systemPrompt, userPrompt, validateTopicExpansion);

  return {
    topicId: topic.id,
    topicName: topic.name,
    conceptOverview: json.conceptOverview || "No overview generated.",
    mathematicalExplanation: json.mathematicalExplanation || undefined,
    examples: json.examples || [],
    pastYearPatterns: json.pastYearPatterns || "No pattern data available.",
    articles,
    youtubeResources,
    academicReferences,
    generatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// 6. Link Validator — Verify URLs are accessible
// ============================================================================

export async function validateLinks(
  resources: WebResource[]
): Promise<WebResource[]> {
  const validated = await Promise.all(
    resources.map(async (r) => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(r.url, {
          method: "HEAD",
          signal: controller.signal,
          redirect: "follow",
        });
        clearTimeout(timeout);
        return { ...r, verified: res.ok };
      } catch {
        return { ...r, verified: false };
      }
    })
  );
  return validated;
}

// ============================================================================
// Structure Validation Functions
// ============================================================================

export function validateSyllabus(obj: any): string | null {
  if (!obj || typeof obj !== "object") return "Expected an object representing a syllabus";
  const errors: string[] = [];
  if (!obj.subject || typeof obj.subject !== "string" || obj.subject.trim() === "") {
    errors.push("Missing or empty 'subject' field");
  }
  if (!obj.university || typeof obj.university !== "string" || obj.university.trim() === "") {
    errors.push("Missing or empty 'university' field");
  }
  if (!obj.semester || typeof obj.semester !== "string" || obj.semester.trim() === "") {
    errors.push("Missing or empty 'semester' field");
  }
  if (!Array.isArray(obj.units) || obj.units.length === 0) {
    errors.push("Missing or empty 'units' array");
  } else {
    obj.units.forEach((unit: any, ui: number) => {
      const prefix = `Unit ${ui + 1} (Number: ${unit.unitNumber || 'unknown'})`;
      if (!unit.title || typeof unit.title !== "string" || unit.title.trim() === "") {
        errors.push(`${prefix} has missing or empty 'title'`);
      }
      if (!Array.isArray(unit.topics) || unit.topics.length === 0) {
        errors.push(`${prefix} has missing or empty 'topics' array`);
      } else {
        unit.topics.forEach((topic: any, ti: number) => {
          const tPrefix = `${prefix}, Topic ${ti + 1} ('${topic.name || 'unnamed'}')`;
          if (!topic.name || typeof topic.name !== "string" || topic.name.trim() === "") {
            errors.push(`${tPrefix} has missing or empty 'name'`);
          }
          if (!Array.isArray(topic.subtopics) || topic.subtopics.length === 0) {
            errors.push(`${tPrefix} has missing or empty 'subtopics' array`);
          } else {
            topic.subtopics.forEach((sub: any, si: number) => {
              if (!sub.name || typeof sub.name !== "string" || sub.name.trim() === "") {
                errors.push(`${tPrefix}, Subtopic ${si + 1} is missing a 'name'`);
              }
            });
          }
        });
      }
    });
  }
  return errors.length > 0 ? errors.join("; ") : null;
}

export function validateRoadmap(obj: any): string | null {
  if (!obj || typeof obj !== "object") return "Expected an object representing a roadmap";
  const errors: string[] = [];
  if (!Array.isArray(obj.units) || obj.units.length === 0) {
    errors.push("Missing or empty 'units' array");
  } else {
    obj.units.forEach((unit: any, ui: number) => {
      const prefix = `Unit ${ui + 1} (Title: ${unit.title || 'unknown'})`;
      if (!Array.isArray(unit.topics) || unit.topics.length === 0) {
        errors.push(`${prefix} has missing or empty 'topics' array`);
      } else {
        unit.topics.forEach((topic: any, ti: number) => {
          const tPrefix = `${prefix}, Topic ${ti + 1} ('${topic.name || 'unnamed'}')`;
          if (!topic.id) errors.push(`${tPrefix} is missing 'id'`);
          if (!topic.name || typeof topic.name !== "string" || topic.name.trim() === "") {
            errors.push(`${tPrefix} has missing or empty 'name'`);
          }
          if (!topic.difficulty || !["easy", "medium", "hard"].includes(topic.difficulty)) {
            errors.push(`${tPrefix} has invalid difficulty '${topic.difficulty}' (expected easy/medium/hard)`);
          }
          if (typeof topic.estimatedMinutes !== "number" || topic.estimatedMinutes <= 0) {
            errors.push(`${tPrefix} has invalid estimatedMinutes (must be a positive number)`);
          }
        });
      }
    });
  }
  if (!obj.revisionStrategy || typeof obj.revisionStrategy !== "string" || obj.revisionStrategy.trim() === "") {
    errors.push("Missing or empty 'revisionStrategy' field");
  }
  if (!Array.isArray(obj.suggestedSchedule) || obj.suggestedSchedule.length === 0) {
    errors.push("Missing or empty 'suggestedSchedule' array");
  }
  return errors.length > 0 ? errors.join("; ") : null;
}

export function validateTopicExpansion(obj: any): string | null {
  if (!obj || typeof obj !== "object") return "Expected an object representing a topic expansion";
  const errors: string[] = [];
  if (!obj.conceptOverview || typeof obj.conceptOverview !== "string" || obj.conceptOverview.trim().length < 50) {
    errors.push("Missing or too short 'conceptOverview' (should be a comprehensive overview)");
  }
  if (!Array.isArray(obj.examples) || obj.examples.length === 0) {
    errors.push("Missing or empty 'examples' array");
  } else {
    obj.examples.forEach((example: any, ei: number) => {
      if (typeof example !== "string" || example.trim().length < 10) {
        errors.push(`Example ${ei + 1} is missing or too short`);
      }
    });
  }
  if (!obj.pastYearPatterns || typeof obj.pastYearPatterns !== "string" || obj.pastYearPatterns.trim() === "") {
    errors.push("Missing or empty 'pastYearPatterns' field");
  }
  return errors.length > 0 ? errors.join("; ") : null;
}

export function validatePracticalProject(obj: any): string | null {
  if (!obj || typeof obj !== "object") return "Expected an object representing a practical project";
  const errors: string[] = [];
  if (!obj.title || typeof obj.title !== "string" || obj.title.trim() === "") {
    errors.push("Missing or empty 'title' field");
  }
  if (!obj.description || typeof obj.description !== "string" || obj.description.trim() === "") {
    errors.push("Missing or empty 'description' field");
  }
  if (!obj.difficulty || !["beginner", "intermediate", "advanced"].includes(obj.difficulty)) {
    errors.push("Missing or invalid 'difficulty' (expected beginner/intermediate/advanced)");
  }
  if (typeof obj.estimatedHours !== "number" || obj.estimatedHours <= 0) {
    errors.push("Missing or invalid 'estimatedHours' (must be a positive number)");
  }
  if (!Array.isArray(obj.techStack) || obj.techStack.length === 0) {
    errors.push("Missing or empty 'techStack' array");
  }
  if (!Array.isArray(obj.learningObjectives) || obj.learningObjectives.length === 0) {
    errors.push("Missing or empty 'learningObjectives' array");
  }
  if (!Array.isArray(obj.steps) || obj.steps.length === 0) {
    errors.push("Missing or empty 'steps' array");
  }
  return errors.length > 0 ? errors.join("; ") : null;
}

// ============================================================================
// Groq LLM Helper — Structured JSON responses
// ============================================================================

export async function callGroqJSON(
  systemPrompt: string,
  userPrompt: string,
  validate?: (obj: any) => string | null,
  options?: { temperature?: number }
): Promise<any> {
  const groqKey = getGroqKey();
  const openrouterKey = process.env.OPENROUTER_API_KEY;

  const parseJsonContent = (content: string) => {
    // 1. Remove reasoning / think blocks (e.g. <think>...</think>)
    let cleaned = content.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

    // 2. Remove markdown code fences if wrapped in ```json ... ``` or ``` ... ```
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch) {
      cleaned = fenceMatch[1].trim();
    }

    // 3. Try parsing directly
    try {
      return JSON.parse(cleaned);
    } catch {
      // 4. If direct parse fails, try extracting first outermost { ... } or [ ... ]
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        const candidate = cleaned.slice(firstBrace, lastBrace + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          // continue to array check
        }
      }

      const firstBracket = cleaned.indexOf("[");
      const lastBracket = cleaned.lastIndexOf("]");
      if (firstBracket !== -1 && lastBracket > firstBracket) {
        const candidate = cleaned.slice(firstBracket, lastBracket + 1);
        return JSON.parse(candidate);
      }

      // Re-throw original parse error if recovery fails
      return JSON.parse(cleaned);
    }
  };

  const DEPRECATED_MODELS = new Set([
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
    "llama-3.2-90b-vision-preview",
    "qwen/qwen3-32b",
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "moonshotai/kimi-k2-instruct",
    "meta-llama/llama-3.3-70b-instruct:free",
    "google/gemma-3-27b-it:free",
    "mistralai/mistral-small-3.1-24b-instruct:free",
    "qwen/qwen3-32b:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "nvidia/nemotron-nano-9b-v2:free",
    "qwen/qwen3-coder:free",
  ]);

  const VERIFIED_GROQ_MODELS = [
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.6-27b",
    "groq/compound",
  ];

  const VERIFIED_OPENROUTER_MODELS = [
    "nvidia/nemotron-3-super-120b-a12b:free",
    "nex-agi/nex-n2.5-pro:free",
    "cohere/north-mini-code:free",
    "liquid/lfm-2.5-2.6b:free",
    "nex-agi/nex-n2.5-mini:free",
  ];

  // 1) Try Groq — multiple models in priority order with verified fallbacks always present
  const configuredGroqModels = [
    GROQ_MODEL,
    ...(process.env.GROQ_FALLBACK_MODELS || "")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
    ...VERIFIED_GROQ_MODELS,
  ].filter((m) => !DEPRECATED_MODELS.has(m));

  const groqModels = Array.from(new Set(configuredGroqModels));

  const configuredOpenRouterModels = [
    ...(process.env.OPENROUTER_MODELS || "").split(",").map((m) => m.trim()).filter(Boolean),
    ...VERIFIED_OPENROUTER_MODELS,
  ]
    .filter((m) => m.toLowerCase().includes(":free"))
    .filter((m) => !DEPRECATED_MODELS.has(m));

  const fallbackModels = Array.from(new Set(configuredOpenRouterModels));

  // Build the list of all models in priority order
  const executionQueue: Array<{ provider: "groq" | "openrouter"; model: string }> = [
    ...(groqKey ? groqModels.map(m => ({ provider: "groq" as const, model: m })) : []),
    ...(openrouterKey ? fallbackModels.map(m => ({ provider: "openrouter" as const, model: m })) : []),
  ];

  if (executionQueue.length === 0) {
    throw new Error("Neither GROQ_API_KEY nor OPENROUTER_API_KEY is configured");
  }

  let queueIndex = 0;
  let isCorrectionActive = false;
  let lastFailedOutput: string | null = null;
  let lastValidationError: string | null = null;

  // Prompts that will be used for execution
  let activeSystemPrompt = systemPrompt;
  let activeUserPrompt = userPrompt;

  let lastErrorMsg: string | null = null;

  while (queueIndex < executionQueue.length) {
    const { provider, model } = executionQueue[queueIndex];
    let keyAttempt = 0;
    const maxKeyRetries = provider === "groq" ? groqKeyManager.keyCount : 1;

    let modelExecutionFailed = false;

    while (keyAttempt < maxKeyRetries) {
      const apiKey = provider === "groq" ? groqKeyManager.getCurrentKey() : openrouterKey;
      if (!apiKey) {
        break;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), LLM_TIMEOUT);

      try {
        console.log(`[Copilot] Requesting ${provider} model: ${model} (Correction Active: ${isCorrectionActive})`);
        
        let url = "";
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        const safeSystemPrompt = activeSystemPrompt.toLowerCase().includes("json")
          ? activeSystemPrompt
          : `${activeSystemPrompt}\nReturn your response as a valid JSON object.`;
        const bodyPayload: any = {
          model,
          messages: [
            { role: "system", content: safeSystemPrompt },
            { role: "user", content: activeUserPrompt },
          ],
          temperature: options?.temperature !== undefined ? options.temperature : 0.1,
          max_tokens: 8000,
          response_format: { type: "json_object" },
        };

        if (provider === "groq") {
          url = "https://api.groq.com/openai/v1/chat/completions";
          headers["Authorization"] = `Bearer ${apiKey}`;
        } else {
          url = "https://openrouter.ai/api/v1/chat/completions";
          headers["Authorization"] = `Bearer ${apiKey}`;
          headers["HTTP-Referer"] = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
          headers["X-Title"] = "AI Academic Copilot";
        }

        const res = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          const message = err.error?.message || res.statusText;
          lastErrorMsg = `${provider} ${model} failed (${res.status}): ${message}`;
          console.warn(`[Copilot] ${lastErrorMsg}`);

          if (provider === "groq" && (res.status === 429 || res.status === 402 || res.status === 403)) {
            console.warn(`[Copilot] Rotating Groq key...`);
            groqKeyManager.rotateKey();
            keyAttempt++;
            continue;
          }

          modelExecutionFailed = true;
          break;
        }

        const data = await res.json();
        const content = data.choices?.[0]?.message?.content || "{}";
        console.log(`[Copilot] Received response from ${provider} model: ${model}`);

        let parsed: any;
        try {
          parsed = parseJsonContent(content);
          
          let validationError: string | null = null;
          if (validate) {
            validationError = validate(parsed);
          }

          if (validationError) {
            throw new Error(`Validation failed: ${validationError}`);
          }

          console.log(`[Copilot] JSON validation passed for model: ${model}`);
          return parsed;
        } catch (e: any) {
          const errorMsg = e.message || String(e);
          console.warn(`[Copilot] JSON validation/parsing failed for model ${model}:`, errorMsg);
          lastErrorMsg = errorMsg;

          if (!isCorrectionActive) {
            console.log(`[Copilot] Attempting self-correction retry on the same model: ${model}`);
            isCorrectionActive = true;
            lastFailedOutput = content;
            lastValidationError = errorMsg;

            activeSystemPrompt = `You are a JSON repair assistant. Fix the JSON output to make it syntactically correct and structurally match the schema requirements.`;
            activeUserPrompt = `The previous JSON response failed validation.
Error detail: ${lastValidationError}

Here is the failed JSON content that needs to be fixed:
\`\`\`
${lastFailedOutput}
\`\`\`

Provide the complete, corrected JSON object. Return ONLY valid JSON, no markdown fences, no explanation text.`;
            
            continue;
          } else {
            console.log(`[Copilot] Correction attempt failed on ${model}. Escalating to the next model...`);
            lastFailedOutput = content;
            lastValidationError = errorMsg;

            activeSystemPrompt = `You are a JSON repair assistant. Fix the JSON output to make it syntactically correct and structurally match the schema requirements.`;
            activeUserPrompt = `The previous JSON response failed validation.
Error detail: ${lastValidationError}

Here is the failed JSON content that needs to be fixed:
\`\`\`
${lastFailedOutput}
\`\`\`

Provide the complete, corrected JSON object. Return ONLY valid JSON, no markdown fences, no explanation text.`;

            isCorrectionActive = true;
            modelExecutionFailed = true;
            break;
          }
        }
      } catch (e: any) {
        clearTimeout(timeout);
        lastErrorMsg = e?.message || String(e);
        console.warn(`[Copilot] Request error with ${provider} model ${model}: ${lastErrorMsg}`);
        modelExecutionFailed = true;
        break;
      }
    }

    queueIndex++;
  }

  throw new Error(`All LLM models and fallbacks failed to return valid JSON. Last error: ${lastErrorMsg}`);
}

// ============================================================================
// Full Pipeline — Run all steps in sequence
// ============================================================================

export async function runFullPipeline(query: string): Promise<{
  syllabus: ParsedSyllabus;
  roadmap: StudyRoadmap;
}> {
  const parsedQuery = parseQueryParts(query);
  console.log("[Copilot] Parsed query:", parsedQuery);

  // Step 1: Search web (non-fatal if it fails)
  let searchResults: SearchResult[] = [];
  let rawText: string | null = null;

  try {
    const searchData = await searchSyllabus(query);
    searchResults = searchData.results;
    rawText = searchData.rawText;
    console.log(`[Copilot] Web search returned ${searchResults.length} results`);
  } catch (e) {
    console.warn("[Copilot] Web search failed entirely — using LLM knowledge:", e);
  }

  // Step 2: Parse/generate syllabus (LLM knowledge + web context)
  let syllabus: ParsedSyllabus;
  try {
    syllabus = await parseSyllabus(query, rawText || "", searchResults, parsedQuery);
  } catch (e) {
    console.warn("[Copilot] Primary parse failed, trying pure knowledge generation:", e);
    syllabus = await generateSyllabusFromKnowledge(
      parsedQuery.subject,
      parsedQuery.university,
      parsedQuery.semester
    );
  }

  if (syllabus.totalTopics === 0) {
    throw new Error(`Could not generate syllabus for "${query}". Try being more specific (e.g., "Theory of Computation, Semester 6, your university")`);
  }

  console.log(`[Copilot] Syllabus: ${syllabus.subject} — ${syllabus.units.length} units, ${syllabus.totalTopics} topics`);

  // Step 3: Generate roadmap
  const roadmap = await generateRoadmap(syllabus);

  return { syllabus, roadmap };
}

export interface ActiveRoadmapRecord {
  subject: string;
  currentUnit: number;
  totalUnits: number;
  updatedAt: string;
}

export async function saveActiveRoadmap(
  userId: string,
  roadmap: StudyRoadmap,
  subject: string
): Promise<void> {
  if (!userId || !roadmap) return;

  const payload = {
    user_id: userId,
    subject,
    roadmap_data: roadmap,
    current_unit: 1,
    updated_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabase.from("active_roadmaps").upsert(payload, {
      onConflict: "user_id,subject",
    });
    if (error) {
      throw error;
    }
    await saveUserInsights(userId, {
      activeRoadmapSubject: subject,
      activeRoadmapUnit: 1,
      activeRoadmapTotalUnits: roadmap.units.length,
    });
  } catch {
    // Fallback persistence for local development when table is unavailable.
    const profile = getUserProfile(userId);
    const savedRoadmaps = profile.preferences?.savedRoadmaps || {};
    const roadmapEntry = {
      subject,
      currentUnit: 1,
      totalUnits: roadmap.units.length,
      roadmapData: roadmap,
      updatedAt: new Date().toISOString(),
    };
    updateUserProfile(userId, {
      ...profile,
      preferences: {
        ...(profile.preferences || {}),
        activeRoadmap: roadmapEntry,
        savedRoadmaps: {
          ...savedRoadmaps,
          [subject]: roadmapEntry,
        },
      },
    });
    await saveUserInsights(userId, {
      activeRoadmapSubject: subject,
      activeRoadmapUnit: 1,
      activeRoadmapTotalUnits: roadmap.units.length,
    });
  }
}

export async function getActiveRoadmap(
  userId: string,
  subject?: string
): Promise<ActiveRoadmapRecord | null> {
  if (!userId) return null;

  try {
    let query = supabase
      .from("active_roadmaps")
      .select("subject,current_unit,roadmap_data,updated_at")
      .eq("user_id", userId);

    if (subject) {
      query = query.eq("subject", subject);
    } else {
      query = query.order("updated_at", { ascending: false });
    }

    const { data, error } = await query.limit(1).maybeSingle();

    if (!error && data) {
      const unitCount = Array.isArray((data as any).roadmap_data?.units)
        ? (data as any).roadmap_data.units.length
        : 0;
      return {
        subject: (data as any).subject,
        currentUnit: (data as any).current_unit || 1,
        totalUnits: unitCount,
        updatedAt: (data as any).updated_at,
      };
    }
  } catch {
    // Fallback handled below.
  }

  try {
    const profile = getUserProfile(userId);
    if (subject && profile.preferences?.savedRoadmaps?.[subject]) {
      const entry = profile.preferences.savedRoadmaps[subject];
      return {
        subject: entry.subject,
        currentUnit: entry.currentUnit || 1,
        totalUnits: entry.totalUnits || 0,
        updatedAt: entry.updatedAt || new Date(0).toISOString(),
      };
    }
    const fallback = profile.preferences?.activeRoadmap as
      | {
          subject?: string;
          currentUnit?: number;
          totalUnits?: number;
          updatedAt?: string;
        }
      | undefined;
    if (!fallback?.subject) return null;
    if (subject && fallback.subject !== subject) return null;
    return {
      subject: fallback.subject,
      currentUnit: fallback.currentUnit || 1,
      totalUnits: fallback.totalUnits || 0,
      updatedAt: fallback.updatedAt || new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function getFullActiveRoadmap(
  userId: string,
  subject?: string
): Promise<StudyRoadmap | null> {
  if (!userId) return null;

  try {
    let query = supabase
      .from("active_roadmaps")
      .select("roadmap_data")
      .eq("user_id", userId);

    if (subject) {
      query = query.eq("subject", subject);
    } else {
      query = query.order("updated_at", { ascending: false });
    }

    const { data, error } = await query.limit(1).maybeSingle();

    if (!error && data && (data as any).roadmap_data) {
      return (data as any).roadmap_data as StudyRoadmap;
    }
  } catch {
    // Fallback handled below
  }

  try {
    const profile = getUserProfile(userId);
    if (subject && profile.preferences?.savedRoadmaps?.[subject]?.roadmapData) {
      return profile.preferences.savedRoadmaps[subject].roadmapData as StudyRoadmap;
    }
    const fallback = profile.preferences?.activeRoadmap as any;
    if (!fallback?.roadmapData) return null;
    if (subject && fallback.subject !== subject) return null;
    return fallback.roadmapData as StudyRoadmap;
  } catch {
    return null;
  }
}

export async function listUserRoadmaps(userId: string): Promise<ActiveRoadmapRecord[]> {
  if (!userId) return [];
  try {
    const { data, error } = await supabase
      .from("active_roadmaps")
      .select("subject,current_unit,roadmap_data,updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      return data.map((row: any) => ({
        subject: row.subject,
        currentUnit: row.current_unit || 1,
        totalUnits: Array.isArray(row.roadmap_data?.units) ? row.roadmap_data.units.length : 0,
        updatedAt: row.updated_at,
      }));
    }
  } catch {
    // Fallback below
  }

  try {
    const profile = getUserProfile(userId);
    const saved = profile.preferences?.savedRoadmaps as Record<string, any> | undefined;
    if (saved) {
      return Object.values(saved).map((item: any) => ({
        subject: item.subject,
        currentUnit: item.currentUnit || 1,
        totalUnits: item.totalUnits || (Array.isArray(item.roadmapData?.units) ? item.roadmapData.units.length : 0),
        updatedAt: item.updatedAt || new Date().toISOString(),
      }));
    }
    const fallback = profile.preferences?.activeRoadmap as any;
    if (fallback?.subject) {
      return [{
        subject: fallback.subject,
        currentUnit: fallback.currentUnit || 1,
        totalUnits: fallback.totalUnits || 0,
        updatedAt: fallback.updatedAt || new Date().toISOString(),
      }];
    }
  } catch {
    // ignore
  }
  return [];
}

export async function deleteRoadmap(userId: string, subject: string): Promise<boolean> {
  if (!userId || !subject) return false;
  try {
    const { error } = await supabase
      .from("active_roadmaps")
      .delete()
      .eq("user_id", userId)
      .eq("subject", subject);

    if (error) throw error;
  } catch {
    const profile = getUserProfile(userId);
    if (profile.preferences?.savedRoadmaps) {
      delete profile.preferences.savedRoadmaps[subject];
      updateUserProfile(userId, profile);
    }
  }
  return true;
}

export async function getCachedExpansion(
  userId: string,
  topicId: string
): Promise<TopicExpansion | null> {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from("topic_expansions")
      .select("expansion_data")
      .eq("user_id", userId)
      .eq("topic_id", topicId)
      .maybeSingle();
    if (!error && data) return (data as any).expansion_data as TopicExpansion;
  } catch {
    // fall through to JSON fallback
  }
  try {
    const profile = getUserProfile(userId);
    const cache = (profile.preferences?.expansionCache || {}) as Record<string, TopicExpansion>;
    return cache[topicId] || null;
  } catch {
    return null;
  }
}

export async function saveCachedExpansion(
  userId: string,
  topicId: string,
  subject: string,
  expansion: TopicExpansion
): Promise<void> {
  if (!userId) return;
  try {
    const { error } = await supabase.from("topic_expansions").upsert({
      user_id: userId,
      topic_id: topicId,
      subject,
      expansion_data: expansion,
    });
    if (error) throw error;
  } catch {
    const profile = getUserProfile(userId);
    const cache = (profile.preferences?.expansionCache || {}) as Record<string, TopicExpansion>;
    cache[topicId] = expansion;
    updateUserProfile(userId, {
      ...profile,
      preferences: { ...(profile.preferences || {}), expansionCache: cache },
    });
  }
}
