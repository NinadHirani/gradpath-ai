import { describe, it, expect } from "vitest";
import { createPyqRuntimeRegistry, PyqCapacityError } from "./runtime-store";
import { PYQ_JOB_TTL_MS, PYQ_MAX_OWNERS, PYQ_MAX_OWNER_BYTES } from "./runtime-policy";

const user = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
function job(registry: ReturnType<typeof createPyqRuntimeRegistry>, owner: string, size = 10) {
  const store = registry.getOrCreate(owner);
  const paper = store.createPaper({ subject: "Synthetic", fileName: "Sample 2025.pdf", mimeType: "application/pdf", size, base64: "dGVzdA==" });
  return { store, paper, job: store.createJobWithPapers("Synthetic", [paper]) };
}

describe("private bounded past-paper jobs", () => {
  it("separates jobs and raw papers for each authenticated identity", () => {
    const registry = createPyqRuntimeRegistry();
    const a = job(registry, user(1));
    const b = job(registry, user(2));
    expect(registry.getExisting(user(1))?.getJob(a.job.id)).toEqual(a.job);
    expect(b.store.getJob(a.job.id)).toBeNull();
    expect(b.store.getPapersByIds([a.paper.id])).toEqual([]);
    expect(b.store.deleteJob(a.job.id)).toBe(false);
    expect(registry.getExisting(user(3))).toBeNull();
    expect(() => registry.getOrCreate("anonymous")).toThrow();
  });
  it("deletes raw papers when the owner clears a job", () => {
    const registry = createPyqRuntimeRegistry();
    const a = job(registry,user(1));
    expect(a.store.deleteJob(a.job.id)).toBe(true);
    expect(a.store.getPaper(a.paper.id)).toBeNull();
    expect(registry.getExisting(user(1))).toBeNull();
  });
  it("expires all data together and frees capacity", () => {
    let time = 10000000;
    const registry = createPyqRuntimeRegistry(() => time);
    const a = job(registry,user(1));
    time += PYQ_JOB_TTL_MS;
    expect(registry.getExisting(user(1))).toBeNull();
    expect(a.store.getJob(a.job.id)).toBeNull();
    expect(a.store.getPaper(a.paper.id)).toBeNull();
    expect(job(registry,user(1)).job.id).not.toBe(a.job.id);
  });
  it("limits owner bytes and jobs, and never evicts another active owner", () => {
    const registry = createPyqRuntimeRegistry();
    const a = job(registry,user(1),PYQ_MAX_OWNER_BYTES);
    expect(() => job(registry,user(1))).toThrow(PyqCapacityError);
    for(let i=2;i<=PYQ_MAX_OWNERS;i++) job(registry,user(i));
    expect(() => job(registry,user(PYQ_MAX_OWNERS+1))).toThrow(PyqCapacityError);
    expect(registry.getExisting(user(1))?.getJob(a.job.id)).toEqual(a.job);
    a.store.deleteJob(a.job.id);
    expect(job(registry,user(PYQ_MAX_OWNERS+1)).job.id).toBeTruthy();
  });
  it("keeps previous answer batches while replacing the same cluster", () => {
    const registry = createPyqRuntimeRegistry();
    const a = job(registry,user(1));
    const answer = (clusterId: string, text: string) => ({ id: clusterId, clusterId, subject:"Synthetic", question:"Example?", marks:5, frequency:1, yearsAsked:[], answer:text, figure:null, table:null, generatedAt:"2025-01-01" });
    a.store.setGeneratedAnswers(a.job.id,[answer("a","first")]);
    a.store.setGeneratedAnswers(a.job.id,[answer("b","second")]);
    const updated = a.store.setGeneratedAnswers(a.job.id,[answer("a","revised")]);
    expect(updated.generatedAnswers.map(x=>x.answer)).toEqual(["revised","second"]);
  });
});
