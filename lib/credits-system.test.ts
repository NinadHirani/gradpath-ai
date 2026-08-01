import { describe, expect, it, vi } from "vitest";

const { mockFrom } = vi.hoisted(() => ({
  mockFrom: vi.fn(() => ({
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
}));

// Mock supabase
vi.mock("./supabase", () => ({
  supabase: {
    from: mockFrom,
  },
  supabaseAdmin: {
    from: mockFrom,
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
    mockFrom.mockImplementationOnce(() => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            single: () => Promise.resolve({ data: { chat_messages_used: 5 }, error: null }),
          }),
        }),
      }),
    }) as any);

    const result = await checkCredit("u1", "chat_messages");
    expect(result.canUse).toBe(false);
    expect(result.remaining).toBe(0);
  });
});

