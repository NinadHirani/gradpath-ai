import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock supabase before importing the tested module
vi.mock("./supabase", () => ({
  supabase: {},
  supabaseAdmin: {},
}));

vi.mock("./user-profile-json", () => ({
  getUserProfile: vi.fn(),
  updateUserProfile: vi.fn(),
}));

vi.mock("./dashboard-store", () => ({
  saveUserInsights: vi.fn(),
}));

// Mock groq-key-manager
vi.mock("./groq-key-manager", () => ({
  groqKeyManager: {
    getCurrentKey: () => "mock-groq-key",
    rotateKey: vi.fn(),
    keyCount: 1,
    currentIndex: 0,
  },
}));

// Mock config
vi.mock("./config", () => ({
  GROQ_MODEL: "openai/gpt-oss-120b",
}));

import {
  validateSyllabus,
  validateRoadmap,
  validateTopicExpansion,
  validatePracticalProject,
  callGroqJSON,
} from "./copilot-engine";

// Set environment variables for testing
process.env.GROQ_API_KEY = "mock-groq-key";

describe("copilot-engine structure validation", () => {
  it("validateSyllabus checks valid and invalid syllabus objects", () => {
    const validSyllabus = {
      subject: "Computer Networks",
      university: "GTU",
      semester: "Sem 5",
      units: [
        {
          unitNumber: 1,
          title: "Introduction",
          topics: [
            {
              name: "Network topologies",
              subtopics: [{ name: "Mesh topology" }],
            },
          ],
        },
      ],
      totalTopics: 1,
    };
    expect(validateSyllabus(validSyllabus)).toBeNull();

    const invalidSyllabus = {
      subject: "",
      university: "GTU",
      semester: "Sem 5",
      units: [],
      totalTopics: 0,
    };
    const errors = validateSyllabus(invalidSyllabus);
    expect(errors).not.toBeNull();
    expect(errors).toContain("Missing or empty 'subject' field");
    expect(errors).toContain("Missing or empty 'units' array");
  });

  it("validateRoadmap checks valid and invalid roadmap objects", () => {
    const validRoadmap = {
      units: [
        {
          id: "unit-1",
          title: "Introduction",
          topics: [
            {
              id: "u1-t1",
              name: "Topic 1",
              difficulty: "easy",
              estimatedMinutes: 45,
            },
          ],
        },
      ],
      revisionStrategy: "Do reviews",
      suggestedSchedule: [
        {
          day: 1,
          label: "Day 1",
          topicIds: ["u1-t1"],
          type: "study",
          estimatedMinutes: 45,
        },
      ],
    };
    expect(validateRoadmap(validRoadmap)).toBeNull();

    const invalidRoadmap = {
      units: [],
      revisionStrategy: "",
      suggestedSchedule: [],
    };
    const errors = validateRoadmap(invalidRoadmap);
    expect(errors).not.toBeNull();
    expect(errors).toContain("Missing or empty 'units' array");
    expect(errors).toContain("Missing or empty 'revisionStrategy' field");
  });

  it("validateTopicExpansion checks valid and invalid objects", () => {
    const validExpansion = {
      conceptOverview: "This is a detailed overview of the topic that is long enough to meet the 50 characters requirement.",
      examples: ["Here is a detailed example of the concept."],
      pastYearPatterns: "It appears in Sem 5 exams regularly.",
    };
    expect(validateTopicExpansion(validExpansion)).toBeNull();

    const invalidExpansion = {
      conceptOverview: "Too short",
      examples: [],
      pastYearPatterns: "",
    };
    const errors = validateTopicExpansion(invalidExpansion);
    expect(errors).not.toBeNull();
    expect(errors).toContain("Missing or too short 'conceptOverview'");
    expect(errors).toContain("Missing or empty 'examples' array");
  });

  it("validatePracticalProject checks valid and invalid objects", () => {
    const validProject = {
      title: "Build a Compiler",
      description: "A simple compiler project",
      difficulty: "advanced",
      estimatedHours: 20,
      techStack: ["NodeJS", "TypeScript"],
      learningObjectives: ["Understand lexer", "Understand parser"],
      steps: ["Step 1", "Step 2"],
    };
    expect(validatePracticalProject(validProject)).toBeNull();

    const invalidProject = {
      title: "",
      description: "",
      difficulty: "invalid_diff",
      estimatedHours: 0,
      techStack: [],
      learningObjectives: [],
      steps: [],
    };
    const errors = validatePracticalProject(invalidProject);
    expect(errors).not.toBeNull();
    expect(errors).toContain("Missing or empty 'title' field");
    expect(errors).toContain("Missing or invalid 'difficulty'");
  });
});

describe("callGroqJSON self-correction loop", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns parsed JSON directly on success", async () => {
    const mockResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({ subject: "Maths", university: "MU", semester: "Sem 1", units: [{ title: "Calculus", topics: [{ name: "Integrals", subtopics: [{ name: "Double integrals" }] }] }], totalTopics: 1 }),
          },
        },
      ],
    };

    const globalFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });
    vi.stubGlobal("fetch", globalFetch);

    const result = await callGroqJSON("system", "user", validateSyllabus);
    expect(result.subject).toBe("Maths");
    expect(globalFetch).toHaveBeenCalledTimes(1);
  });

  it("triggers self-correction retry on the same model when parsing fails, and succeeds on retry", async () => {
    const firstResponse = {
      choices: [
        {
          message: {
            content: "Malformed JSON { not closed",
          },
        },
      ],
    };

    const secondResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({ subject: "Physics", university: "MU", semester: "Sem 2", units: [{ title: "Optics", topics: [{ name: "Lenses", subtopics: [{ name: "Concave" }] }] }], totalTopics: 1 }),
          },
        },
      ],
    };

    let callCount = 0;
    const globalFetch = vi.fn().mockImplementation(async () => {
      callCount++;
      return {
        ok: true,
        json: async () => (callCount === 1 ? firstResponse : secondResponse),
      };
    });
    vi.stubGlobal("fetch", globalFetch);

    const result = await callGroqJSON("system", "user", validateSyllabus);
    expect(result.subject).toBe("Physics");
    expect(callCount).toBe(2);
  });

  it("escalates to the next model in fallback list when self-correction fails on the first model", async () => {
    process.env.OPENROUTER_API_KEY = "mock-openrouter-key";

    const brokenResponse = {
      choices: [
        {
          message: {
            content: "Still broken JSON",
          },
        },
      ],
    };

    const successResponse = {
      choices: [
        {
          message: {
            content: JSON.stringify({ subject: "Chemistry", university: "MU", semester: "Sem 3", units: [{ title: "Organic", topics: [{ name: "Alkanes", subtopics: [{ name: "Methane" }] }] }], totalTopics: 1 }),
          },
        },
      ],
    };

    let callCount = 0;
    const globalFetch = vi.fn().mockImplementation(async (url) => {
      callCount++;
      if (callCount === 3) {
        return {
          ok: true,
          json: async () => successResponse,
        };
      }
      return {
        ok: true,
        json: async () => brokenResponse,
      };
    });
    vi.stubGlobal("fetch", globalFetch);

    const result = await callGroqJSON("system", "user", validateSyllabus);
    expect(result.subject).toBe("Chemistry");
    expect(callCount).toBe(3);
  });

  it("correctly parses JSON containing <think> reasoning tags and markdown preamble/fences", async () => {
    const rawContent = `<think>
I need to generate a syllabus for Data Science.
The user wants valid JSON.
</think>
Here is the requested syllabus:
\`\`\`json
{
  "subject": "Data Science",
  "university": "MU",
  "semester": "Sem 4",
  "units": [
    {
      "title": "Statistics",
      "topics": [{ "name": "Probability", "subtopics": [{ "name": "Bayes Theorem" }] }]
    }
  ],
  "totalTopics": 1
}
\`\`\`
Hope this helps!`;

    const mockResponse = {
      choices: [
        {
          message: {
            content: rawContent,
          },
        },
      ],
    };

    const globalFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    });
    vi.stubGlobal("fetch", globalFetch);

    const result = await callGroqJSON("system", "user", validateSyllabus);
    expect(result.subject).toBe("Data Science");
    expect(result.units[0].title).toBe("Statistics");
  });
});
