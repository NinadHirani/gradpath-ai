import type { RoadmapUnit, RoadmapTopic, StudyRoadmap } from "./copilot-types";

export type NodeState = "completed" | "current" | "locked";

export function getTopicState(
  topic: RoadmapTopic,
  topicsOrCompleted: RoadmapTopic[] | Set<string>,
  roadmap?: StudyRoadmap
): NodeState {
  const isCompleted = topicsOrCompleted instanceof Set
    ? topicsOrCompleted.has(topic.id) || topic.status === "completed"
    : topic.status === "completed";

  if (isCompleted) return "completed";

  if (topicsOrCompleted instanceof Set) {
    const allTopics = roadmap ? roadmap.units.flatMap((u) => u.topics) : [];
    const unmet = topic.prerequisites.some((prereqId) => {
      if (topicsOrCompleted.has(prereqId)) return false;
      const prereq = allTopics.find((t) => t.id === prereqId);
      return prereq && prereq.status !== "completed";
    });
    return unmet ? "locked" : "current";
  } else {
    const unmet = topic.prerequisites.some((prereqId) => {
      const prereq = topicsOrCompleted.find((t) => t.id === prereqId);
      return prereq && prereq.status !== "completed";
    });
    return unmet ? "locked" : "current";
  }
}

export function getUnitState(
  unit: RoadmapUnit,
  topicsOrCompleted: RoadmapTopic[] | Set<string>,
  roadmap?: StudyRoadmap
): NodeState {
  const states = unit.topics.map((t) => getTopicState(t, topicsOrCompleted, roadmap));
  if (states.every((s) => s === "completed")) return "completed";
  if (states.some((s) => s === "locked") && states.every((s) => s !== "current")) return "locked";
  return "current";
}
