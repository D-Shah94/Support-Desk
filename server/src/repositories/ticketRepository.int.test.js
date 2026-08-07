// Integration test - needs a real, migrated Postgres (DATABASE_URL). Not run by
// the default `npm test`; run explicitly via `npm run test:integration`.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { query, closePool } from "../db.js";
import * as userRepository from "../repositories/userRepository.js";
import * as ticketRepository from "./ticketRepository.js";

let requester;
let assignee;
let ticket;

beforeAll(async () => {
  const suffix = randomUUID();
  requester = await userRepository.create({
    email: `test-requester-${suffix}@vitest.local`,
    name: "Test Requester",
    passwordHash: "not-a-real-hash",
  });
  assignee = await userRepository.create({
    email: `test-assignee-${suffix}@vitest.local`,
    name: "Test Assignee",
    passwordHash: "not-a-real-hash",
  });
  ticket = await ticketRepository.create({
    subject: "Integration test ticket",
    description: "",
    priority: "medium",
    requesterId: requester.id,
  });
});

afterAll(async () => {
  await query("DELETE FROM tickets WHERE id = $1", [ticket.id]);
  await query("DELETE FROM users WHERE id = $1", [requester.id]);
  await query("DELETE FROM users WHERE id = $1", [assignee.id]);
  await closePool();
});

describe("updateVisibleTo - self-unassign visibility regression", () => {
  it("lets the requester assign the ticket to someone else", async () => {
    const updated = await ticketRepository.updateVisibleTo(ticket.id, requester.id, {
      assigneeId: assignee.id,
    });

    expect(updated).not.toBeNull();
    expect(updated.assignee).toBe(assignee.email);
  });

  it("returns the updated ticket (not null) when the assignee unassigns themselves, even though they lose visibility as a result", async () => {
    // assignee is NOT the requester, so unassigning removes their own visibility.
    // Before the fix, the post-update re-fetch used the *new* state and returned
    // null here, which the service layer then reported as a false 404.
    const updated = await ticketRepository.updateVisibleTo(ticket.id, assignee.id, {
      assigneeId: null,
    });

    expect(updated).not.toBeNull();
    expect(updated.assignee).toBeNull();
  });

  it("confirms the assignee genuinely lost visibility (findByIdVisibleTo returns null for them now)", async () => {
    const visible = await ticketRepository.findByIdVisibleTo(ticket.id, assignee.id);
    expect(visible).toBeNull();
  });

  it("confirms the requester still sees the now-unassigned ticket", async () => {
    const visible = await ticketRepository.findByIdVisibleTo(ticket.id, requester.id);
    expect(visible).not.toBeNull();
    expect(visible.assignee).toBeNull();
  });
});
