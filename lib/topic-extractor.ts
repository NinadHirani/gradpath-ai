import { llmCompleteJSON } from "./llm-provider";
import { StudyPlanTopic } from "./study-path-types";

const EXTRACTION_SYSTEM_PROMPT = `You are an expert academic content analyzer. Given a set of study material chunks, extract all distinct academic topics.
For each topic provide:
- Topic name (concise, exam-ready)
- Parent unit or chapter (if determinable)
- Estimated difficulty: easy | medium | hard
- Estimated study time in hours
- Key subtopics (max 5)

Return ONLY valid JSON. No markdown.
Format: { "topics": [{ "name": "", "unit": "", "difficulty": "", "estimatedHours": 0, "subtopics": [] }] }`;

export async function extractTopicsFromChunks(chunks: string[]): Promise<Partial<StudyPlanTopic>[]> {
  const context = chunks.join("\n\n---\n\n");
  
  const prompt = `Study Material Chunks:\n${context}\n\nExtract topics following the specified format.`;

  try {
    const result = await llmCompleteJSON<{ topics: any[] }>(prompt, EXTRACTION_SYSTEM_PROMPT);
    
    return result.topics.map(t => ({
      name: t.name,
      unit: t.unit,
      subtopics: t.subtopics || [],
      difficultyScore: t.difficulty === 'hard' ? 0.9 : (t.difficulty === 'medium' ? 0.6 : 0.3),
      // priorityScore will be calculated by the scheduler
    }));
  } catch (error) {
    console.error("[TopicExtractor] Failed to extract topics:", error);
    return [];
  }
}
