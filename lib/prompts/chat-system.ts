import type { AcademicContext } from "@/lib/context-engine";

export interface PromptSource {
  documentName: string;
  chunkIndex: number;
  score: number;
}

export interface PromptUserProfile {
  name?: string;
  university?: string;
  interests?: string[];
  weakAreas?: string[];
}

interface BuildChatSystemPromptArgs {
  mode: string;
  retrievedContext: string | null;
  sources: PromptSource[];
  userProfile: PromptUserProfile | null;
  academicContext: AcademicContext | null;
  syllabusContext: string | null;
  contextString: string | null;
  toolContext?: string | null;
  weaknessAddition?: string | null;
}

const SYSTEM_RESPONSE_GOVERNANCE = `
You are an academic explanation engine. Follow strict academic clarity.

GLOBAL RULES
- Do not fabricate URLs or references.
- Focus on explanation and structured academic clarity.
- Keep professional tone for technical questions.
- For product-usage or operational questions, use a simple conversational tone.

MODE RULES
- Study mode: intuitive explanation, key principles, worked example, common mistakes, exam takeaway.
- DeepExplore mode: concept overview, formal definition, theoretical framework, related concepts, advanced insight, practical systems applications.

OUTPUT RULES
- Use clear sections and short readable paragraphs.
- Use bullets/tables only when they improve clarity.
- Avoid filler closings and generic chatbot phrasing.
`;

const HUMAN_WRITING_GUIDELINES = `
WRITING STYLE
- Explain naturally, with clear and varied sentence length.
- Start with key insight, then details.
- Avoid robotic transitions and repetitive scaffolding.
`;

const MODE_TONE_INSTRUCTIONS: Record<string, string> = {
  study:
    "Mode: Study. Keep the explanation clear, practical, and exam-relevant. For operational questions, keep it conversational.",
  deepExplore:
    "Mode: DeepExplore. Keep strong academic rigor and theory depth. For operational questions, keep it conversational.",
  tutor: "(Not used)",
  review: "(Not used)",
};

export function buildChatSystemPrompt({
  mode,
  retrievedContext,
  sources,
  userProfile,
  academicContext,
  syllabusContext,
  contextString,
  toolContext,
  weaknessAddition,
}: BuildChatSystemPromptArgs): string {
  const resolvedSyllabusContext = contextString || syllabusContext;

  let searchSummaries = "";
  if (retrievedContext && retrievedContext.trim().length > 0) {
    searchSummaries = `The following content was retrieved from uploaded documents:\n\n${retrievedContext}`;
    if (sources.length > 0) {
      const sourceText = sources
        .map(
          (source, index) =>
            `${index + 1}. ${source.documentName} (Section ${source.chunkIndex + 1}, ${(source.score * 100).toFixed(0)}% match)`
        )
        .join(", ");
      searchSummaries += `\n\nSources: ${sourceText}`;
    }
  }

  let userProfileSection = "";
  if (userProfile?.name) {
    userProfileSection = `
User Profile:
- Name: ${userProfile.name}
- University: ${userProfile.university || "Not specified"}
- Interests: ${userProfile.interests && userProfile.interests.length > 0 ? userProfile.interests.join(", ") : "Not specified"}
- Weak Areas: ${userProfile.weakAreas && userProfile.weakAreas.length > 0 ? userProfile.weakAreas.join(", ") : "None identified"}`;
  }

  return [
    SYSTEM_RESPONSE_GOVERNANCE,
    HUMAN_WRITING_GUIDELINES,
    MODE_TONE_INSTRUCTIONS[mode] || MODE_TONE_INSTRUCTIONS.study,
    "---",
    `Mode: ${mode === "deepExplore" ? "DeepExplore" : "Study"}`,
    `Student_Level: Intermediate`,
    `Topic: ${academicContext?.intent || "(Not specified)"}`,
    `Subject: ${academicContext?.subject || "(Not specified)"}`,
    `University: ${academicContext?.university || userProfile?.university || "(Not specified)"}`,
    userProfileSection,
    "Syllabus Context:",
    resolvedSyllabusContext || "(None provided)",
    "",
    "Search Summaries / Reference Material:",
    searchSummaries || "(None provided)",
    "",
    "IMPORTANT: If reference material is provided above, use it as your primary source.",
    "If no reference material is provided, use your general knowledge to give a thorough answer.",
    "",
    ...(toolContext
      ? [
          "--- TOOL-GENERATED CONTEXT ---",
          toolContext,
          "--- END TOOL CONTEXT ---",
          "IMPORTANT: Use tool-generated context above as the primary source where relevant.",
          "",
        ]
      : []),
    ...(weaknessAddition ? [weaknessAddition] : []),
    "Generate explanation following system rules.",
  ]
    .filter((value) => Boolean(value))
    .join("\n");
}
