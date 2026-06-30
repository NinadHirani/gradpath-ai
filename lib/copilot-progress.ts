import type { RoadmapUnit, RoadmapTopic } from "./copilot-types";

export type NodeState = "completed" | "current" | "locked";

export function getTopicState(
  topic: RoadmapTopic,
  allTopics: RoadmapTopic[]
): NodeState {
  if (topic.status === "completed") return "completed";
  const unmet = topic.prerequisites.some((prereqId) => {
    const prereq = allTopics.find((t) => t.id === prereqId);
    return prereq && prereq.status !== "completed";
  });
  return unmet ? "locked" : "current";
}

export function getUnitState(unit: RoadmapUnit, allTopics: RoadmapTopic[]): NodeState {
  const states = unit.topics.map((t) => getTopicState(t, allTopics));
  if (states.every((s) => s === "completed")) return "completed";
  if (states.some((s) => s === "locked") && states.every((s) => s !== "current")) return "locked";
  return "current";
}
