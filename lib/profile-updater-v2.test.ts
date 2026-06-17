import { describe, expect, it, vi } from "vitest";

// Mock supabase before importing the tested module
vi.mock("./supabase", () => ({
  supabase: {},
  supabaseAdmin: {},
}));

// Mock user-profile-json
vi.mock("./user-profile-json", () => ({
  getUserProfile: vi.fn(),
  updateUserProfile: vi.fn(),
}));

import { extractWeaknesses, extractStrengths } from "./profile-updater-v2";

describe("profile-updater-v2 extraction", () => {
  it("extracts weaknesses from common phrases", () => {
    const msg = "I'm struggling with binary trees and binary search algorithms";
    const weaknesses = extractWeaknesses(msg);
    
    expect(weaknesses.length).toBeGreaterThanOrEqual(1);
    const topics = weaknesses.map(w => w.topic);
    console.log('Extracted weaknesses:', topics);
    expect(topics.some(t => t.includes("binary trees"))).toBe(true);
    expect(topics.some(t => t.includes("binary search algorithms"))).toBe(true);
  });

  it("extracts strengths from common phrases", () => {
    const msg = "I've mastered sorting and I'm good at dynamic programming";
    const strengths = extractStrengths(msg);
    
    expect(strengths.length).toBeGreaterThanOrEqual(1);
    const topics = strengths.map(s => s.topic);
    console.log('Extracted strengths:', topics);
    expect(topics.some(t => t.includes("sorting"))).toBe(true);
    expect(topics.some(t => t.includes("dynamic programming"))).toBe(true);
  });

  it("filters out noise words", () => {
    const msg = "Help me with the concept of recursion";
    const weaknesses = extractWeaknesses(msg);
    
    expect(weaknesses[0].topic).toBe("recursion");
  });
});
