import { callGroqJSON, validatePracticalProject } from './copilot-engine';

export interface PracticalProject {
    title: string;
    description: string;
    difficulty: "beginner" | "intermediate" | "advanced";
    estimatedHours: number;
    techStack: string[];
    learningObjectives: string[];
    steps: string[];
}

export async function generateProjectForTopic(topic: string, subject?: string): Promise<PracticalProject | null> {
    const systemPrompt = `You are a curriculum designer. Generate a hands-on, practical project description for the given academic topic.
The project should help the student apply theoretical knowledge to a real-world scenario.
Output ONLY valid JSON.
Format: {
  "title": "Project Name",
  "description": "Short description",
  "difficulty": "beginner/intermediate/advanced",
  "estimatedHours": 10,
  "techStack": ["list", "of", "tools"],
  "learningObjectives": ["objective 1", "objective 2"],
  "steps": ["Step 1", "Step 2", "Step 3"]
}`;

    const userPrompt = `Topic: ${topic}${subject ? ` (Subject: ${subject})` : ''}
Generate a practical project:`;

    try {
        const project = await callGroqJSON(
            systemPrompt,
            userPrompt,
            validatePracticalProject,
            { temperature: 0.7 }
        );
        return project as PracticalProject;
    } catch (error) {
        console.error('Project generation error:', error);
        return null;
    }
}
