import { describe, expect, it, vi, beforeEach } from "vitest";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("./supabase", () => ({ supabaseAdmin: { rpc } }));
import { checkCredit, DAILY_LIMITS } from "./credits-system";
import { featureQuota, reserveFeatureAttempt, readEntitlement } from "./feature-quota";
const decision = (used: number, allowed = true) => ({ tier: 'free', status: 'active', quotaPlan: 'free',
  used, allowed, limit: 5, remaining: Math.max(0,5-used), resetAt: new Date(Date.now()+3600000).toISOString() });
beforeEach(() => { rpc.mockReset(); });
describe("server quota", () => {
  it("allows usage within limits", async () => {
    rpc.mockResolvedValueOnce({ data: decision(1), error: null });
    const result = await checkCredit("u1", "chat_messages");
    expect(result.canUse).toBe(true);
    expect(result.remaining).toBe(DAILY_LIMITS.chat_messages - 1);
    expect(rpc).toHaveBeenCalledWith('gradpath_feature_quota', { p_user_id: 'u1', p_feature: 'chat_messages', p_reserve: false });
  });
  it("blocks usage when limit reached", async () => {
    rpc.mockResolvedValueOnce({ data: decision(5,false), error: null });
    const result = await checkCredit("u1", "chat_messages");
    expect(result.canUse).toBe(false);
    expect(result.remaining).toBe(0);
  });
  it("reserves the fifth attempt atomically", async () => {
    rpc.mockResolvedValueOnce({ data: decision(5), error: null });
    expect(await reserveFeatureAttempt('u1','chat_messages')).toBeNull();
    expect(rpc).toHaveBeenCalledWith('gradpath_feature_quota', { p_user_id: 'u1', p_feature: 'chat_messages', p_reserve: true });
  });
  it("returns 402 when reservation is refused", async () => {
    rpc.mockResolvedValueOnce({ data: decision(5,false), error: null });
    expect((await reserveFeatureAttempt('u1','chat_messages'))?.status).toBe(402);
  });
  it("fails closed for failed or malformed RPC", async () => {
    rpc.mockRejectedValueOnce(new Error('offline'));
    expect((await reserveFeatureAttempt('u1','chat_messages'))?.status).toBe(503);
    rpc.mockResolvedValueOnce({ data: { ...decision(1), limit: 999 }, error: null });
    expect(await featureQuota('u1','chat_messages',false)).toEqual({ ok: false });
    rpc.mockResolvedValueOnce({ data: { tier: 'pro', status: 'active' }, error: null });
    expect(await readEntitlement('u1')).toBeNull();
  });
});
