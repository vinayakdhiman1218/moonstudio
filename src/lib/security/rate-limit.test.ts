import { describe, it, expect, beforeEach } from "vitest";
import { rateLimit, resetRateLimit } from "./rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    // Each test gets a fresh in-memory store
    resetRateLimit("test-key");
    resetRateLimit("other-key");
  });

  it("allows the first request and decrements remaining", () => {
    const result = rateLimit("test-key", 3, 60_000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
    expect(result.resetAt).toBeGreaterThan(Date.now());
  });

  it("allows requests up to the limit", () => {
    const r1 = rateLimit("test-key", 2, 60_000);
    const r2 = rateLimit("test-key", 2, 60_000);
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
  });

  it("rejects requests beyond the limit", () => {
    rateLimit("test-key", 1, 60_000);
    const result = rateLimit("test-key", 1, 60_000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("tracks separate buckets for different keys", () => {
    rateLimit("test-key", 1, 60_000);
    const blocked = rateLimit("test-key", 1, 60_000);
    const allowed = rateLimit("other-key", 1, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(allowed.allowed).toBe(true);
  });

  it("decrements remaining accurately across requests", () => {
    const r1 = rateLimit("test-key", 3, 60_000);
    const r2 = rateLimit("test-key", 3, 60_000);
    const r3 = rateLimit("test-key", 3, 60_000);
    expect(r1.remaining).toBe(2);
    expect(r2.remaining).toBe(1);
    expect(r3.remaining).toBe(0);
    // All three were allowed
    expect(r1.allowed && r2.allowed && r3.allowed).toBe(true);
    // The fourth is rejected
    expect(rateLimit("test-key", 3, 60_000).allowed).toBe(false);
  });

  it("resetRateLimit clears a key so it can be retried", () => {
    rateLimit("test-key", 1, 60_000);
    expect(rateLimit("test-key", 1, 60_000).allowed).toBe(false);
    resetRateLimit("test-key");
    expect(rateLimit("test-key", 1, 60_000).allowed).toBe(true);
  });

  it("returns a resetAt timestamp in the future", () => {
    const before = Date.now();
    const result = rateLimit("test-key", 5, 1000);
    const after = Date.now();
    expect(result.resetAt).toBeGreaterThanOrEqual(before);
    expect(result.resetAt).toBeLessThanOrEqual(after + 1000);
  });
});
