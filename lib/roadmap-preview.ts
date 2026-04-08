/**
 * Generate mock roadmap preview for onboarding
 * In production, would call actual roadmap generation
 */

export interface RoadmapUnit {
  name: string;
  topics: string[];
}

const MOCK_ROADMAPS: Record<string, RoadmapUnit[]> = {
  "DBMS": [
    { name: "Unit 1: Database Fundamentals", topics: ["ACID properties", "Relational model", "Keys & constraints"] },
    { name: "Unit 2: SQL & Queries", topics: ["SELECT queries", "JOINs", "Aggregate functions", "Subqueries"] },
    { name: "Unit 3: Indexing & Optimization", topics: ["B-trees", "Query optimization", "Transactions", "Locking"] },
    { name: "Unit 4: Advanced Concepts", topics: ["Normalization", "Backup & recovery", "Distributed DB"] },
  ],
  "Operating Systems": [
    { name: "Unit 1: OS Basics", topics: ["Process vs Thread", "CPU scheduling", "Process states"] },
    { name: "Unit 2: Memory Management", topics: ["Virtual memory", "Paging", "Page replacement", "Segmentation"] },
    { name: "Unit 3: Synchronization", topics: ["Mutex & Semaphores", "Deadlocks", "Race conditions"] },
    { name: "Unit 4: I/O & File Systems", topics: ["Disk scheduling", "File allocation", "Buffering"] },
  ],
  "Computer Networks": [
    { name: "Unit 1: Fundamentals", topics: ["OSI model", "TCP/IP stack", "Addressing"] },
    { name: "Unit 2: Data Link Layer", topics: ["MAC addressing", "Ethernet", "Switching"] },
    { name: "Unit 3: Network Layer", topics: ["Routing", "IP protocols", "Subnetting"] },
    { name: "Unit 4: Transport Layer", topics: ["TCP vs UDP", "Flow control", "Congestion control"] },
  ],
  "Data Structures": [
    { name: "Unit 1: Arrays & Lists", topics: ["Array operations", "Linked lists", "Circular lists"] },
    { name: "Unit 2: Stacks & Queues", topics: ["Stack applications", "Queue variations", "Deques"] },
    { name: "Unit 3: Trees", topics: ["Binary trees", "AVL trees", "Binary search trees"] },
    { name: "Unit 4: Graphs & Hashing", topics: ["Graph traversal", "Hash tables", "Collision handling"] },
  ],
};

export function generateRoadmapPreview(subject: string): RoadmapUnit[] {
  return MOCK_ROADMAPS[subject] || [
    { name: "Unit 1: Introduction", topics: ["Basics", "Fundamentals", "Overview"] },
    { name: "Unit 2: Core Concepts", topics: ["Key ideas", "Main theory"] },
    { name: "Unit 3: Applications", topics: ["Practical use", "Examples"] },
  ];
}

export function getRoadmapPreviewSummary(units: RoadmapUnit[]): string {
  const totalTopics = units.reduce((sum, unit) => sum + unit.topics.length, 0);
  const unitCount = units.length;
  return `${unitCount} units, ${totalTopics} topics`;
}
