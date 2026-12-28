import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest, NextResponse } from "next/server";
const { resolve, reserve, generate } = vi.hoisted(() => ({ resolve: vi.fn(), reserve: vi.fn(), generate: vi.fn() }));
vi.mock("@/lib/request-auth", () => ({ resolveRequestUserId: resolve }));
vi.mock("@/lib/feature-quota", () => ({ reserveFeatureAttempt: reserve }));
vi.mock("@/lib/project-generator", () => ({ generateProjectForTopic: generate }));
import { GET, DELETE } from "@/app/api/pyq/route";
import { POST as project } from "@/app/api/copilot/project/route";
import { getPyqRuntimeStore } from "./runtime-store";
const A = "00000000-0000-4000-8000-000000001001";
const B = "00000000-0000-4000-8000-000000001002";
const req = (url: string) => new NextRequest(url);
beforeEach(() => { resolve.mockReset(); reserve.mockReset(); generate.mockReset(); });
describe("route ownership and spend gates", () => {
  it("blocks unauthenticated job status", async () => {
    resolve.mockResolvedValueOnce({ ok: false, response: NextResponse.json({ error: "Authentication required" }, { status: 401 }) });
    expect((await GET(req("http://localhost/api/pyq?jobId=unknown"))).status).toBe(401);
  });
  it("prevents another user from reading or deleting a known job", async () => {
    const store = getPyqRuntimeStore(A);
    const paper = store.createPaper({ subject:"Test",fileName:"example.pdf",mimeType:"application/pdf",size:4,base64:"dGVzdA==" });
    const job = store.createJobWithPapers("Test",[paper]);
    const url = "http://localhost/api/pyq?jobId="+job.id;
    resolve.mockResolvedValue({ ok: true, userId: B });
    expect((await GET(req(url))).status).toBe(404);
    expect((await DELETE(req(url))).status).toBe(404);
    resolve.mockResolvedValue({ ok: true, userId: A });
    expect((await GET(req(url))).status).toBe(200);
    expect((await DELETE(req(url))).status).toBe(200);
    expect(store.getPaper(paper.id)).toBeNull();
  });
  it("rejects costly project generation before calling the provider if quota fails", async () => {
    resolve.mockResolvedValue({ ok:true,userId:A });
    reserve.mockResolvedValue(NextResponse.json({error:"Unavailable"},{status:503}));
    const response = await project(new NextRequest("http://localhost/api/copilot/project",{method:"POST",body:JSON.stringify({topic:"A synthetic topic"})}));
    expect(response.status).toBe(503);
    expect(reserve).toHaveBeenCalledWith(A,"topic_notes_generated");
    expect(generate).not.toHaveBeenCalled();
  });
});
