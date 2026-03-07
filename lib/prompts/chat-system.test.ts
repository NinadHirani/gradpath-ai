import { describe, expect, it } from "vitest";
import { buildChatSystemPrompt } from "./chat-system";
import type { AcademicContext } from "@/lib/context-engine";

const baseAcademicContext: AcademicContext = {
  university: "Gujarat Technological University",
  semester: 5,
  subject: "Computer Networks",
  subjectCode: "CS501",
  intent: "concept_explanation",
  confidence: 0.9,
  rawMatches: ["computer networks"],
};

describe("buildChatSystemPrompt", () => {
  it("uses contextString over syllabusContext when both exist", () => {
    const prompt = buildChatSystemPrompt({
      mode: "study",
      retrievedContext: null,
      sources: [],
      userProfile: null,
      academicContext: baseAcademicContext,
      syllabusContext: "Original syllabus context",
      contextString: "Overridden context from caller",
    });

    expect(prompt).toContain("Syllabus Context:\nOverridden context from caller");
    expect(prompt).not.toContain("Original syllabus context");
  });

  it("renders source citations with section number and percentage", () => {
    const prompt = buildChatSystemPrompt({
      mode: "deepExplore",
      retrievedContext: "OSI layers overview",
      sources: [
        {
          documentName: "Networks Notes",
          chunkIndex: 2,
          score: 0.845,
        },
      ],
      userProfile: {
        name: "Ninad",
        university: "GTU",
        interests: ["Networks"],
        weakAreas: ["Routing"],
      },
      academicContext: baseAcademicContext,
      syllabusContext: null,
      contextString: null,
    });

    expect(prompt).toContain("Sources: 1. Networks Notes (Section 3, 85% match)");
    expect(prompt).toContain("User Profile:");
  });

  it("includes tool and weakness context when provided", () => {
    const prompt = buildChatSystemPrompt({
      mode: "study",
      retrievedContext: null,
      sources: [],
      userProfile: null,
      academicContext: baseAcademicContext,
      syllabusContext: null,
      contextString: null,
      toolContext: "Roadmap generated for Unit 2",
      weaknessAddition: "Student has recurring difficulty with subnetting.",
    });

    expect(prompt).toContain("--- TOOL-GENERATED CONTEXT ---");
    expect(prompt).toContain("Roadmap generated for Unit 2");
    expect(prompt).toContain("Student has recurring difficulty with subnetting.");
  });
});
