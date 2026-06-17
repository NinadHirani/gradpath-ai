import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock supabase
vi.mock("./supabase", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            single: vi.fn(() => Promise.resolve({ data: { chat_messages_used: 1 }, error: null })),
          })),
        })),
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => Promise.resolve({ error: null })),
        })),
      })),
    })),
  },
}));

import { checkCredit, DAILY_LIMITS } from "./credits-system";

describe("credits-system", () => {
  it("allows usage within limits", async () => {
    const result = await checkCredit("u1", "chat_messages");
    expect(result.canUse).toBe(true);
    expect(result.remaining).toBe(DAILY_LIMITS.chat_messages - 1);
  });

  it("blocks usage when limit reached", async () => {
    // Override mock for this test
    const { supabase } = await import("./supabase");
    (supabase.from as any).mockImplementationOnce(() => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: { chat_messages_used: 5 }, error: null }),
          }),
        }),
      }),
    }));

    const result = await checkCredit("u1", "chat_messages");
    expect(result.canUse).toBe(false);
    expect(result.remaining).toBe(0);
  });
});
