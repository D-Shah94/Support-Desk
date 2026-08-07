import { describe, it, expect, vi, beforeEach } from "vitest";
import * as ticketRepository from "../repositories/ticketRepository.js";
import {
  listTicketsFor,
  countOpenTicketsFor,
  getTicketByIdFor,
  countTickets,
  createTicketFor,
  updateTicketFor,
} from "./ticketService.js";

vi.mock("../repositories/ticketRepository.js");

beforeEach(() => {
  vi.resetAllMocks();
});

describe("listTicketsFor", () => {
  it("delegates to findAllVisibleTo", async () => {
    ticketRepository.findAllVisibleTo.mockResolvedValue([{ id: "t1" }]);

    const result = await listTicketsFor("user-1");

    expect(ticketRepository.findAllVisibleTo).toHaveBeenCalledWith("user-1");
    expect(result).toEqual([{ id: "t1" }]);
  });
});

describe("countOpenTicketsFor", () => {
  it("delegates to countByStatusVisibleTo with 'open'", async () => {
    ticketRepository.countByStatusVisibleTo.mockResolvedValue(3);

    const result = await countOpenTicketsFor("user-1");

    expect(ticketRepository.countByStatusVisibleTo).toHaveBeenCalledWith("open", "user-1");
    expect(result).toBe(3);
  });
});

describe("getTicketByIdFor", () => {
  it("returns the ticket when found", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });

    const result = await getTicketByIdFor("t1", "user-1");

    expect(result).toEqual({ id: "t1" });
  });

  it("throws a 404 AppError when not found", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue(null);

    await expect(getTicketByIdFor("t1", "user-1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });
});

describe("countTickets", () => {
  it("delegates to the unscoped countAll", async () => {
    ticketRepository.countAll.mockResolvedValue(42);

    const result = await countTickets();

    expect(result).toBe(42);
  });
});

describe("createTicketFor", () => {
  it("rejects a missing subject", async () => {
    await expect(
      createTicketFor("user-1", { subject: "", description: "" }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rejects a blank (whitespace-only) subject", async () => {
    await expect(
      createTicketFor("user-1", { subject: "   ", description: "" }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rejects a subject over the max length", async () => {
    await expect(
      createTicketFor("user-1", { subject: "a".repeat(201) }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rejects a description over the max length", async () => {
    await expect(
      createTicketFor("user-1", { subject: "ok", description: "a".repeat(5001) }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rejects an invalid priority", async () => {
    await expect(
      createTicketFor("user-1", { subject: "ok", priority: "urgent" }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("trims the subject, defaults description/priority, and delegates to create", async () => {
    ticketRepository.create.mockResolvedValue({ id: "t1" });

    const result = await createTicketFor("user-1", { subject: "  Fix login  " });

    expect(ticketRepository.create).toHaveBeenCalledWith({
      subject: "Fix login",
      description: "",
      priority: "medium",
      requesterId: "user-1",
    });
    expect(result).toEqual({ id: "t1" });
  });
});

describe("updateTicketFor", () => {
  it("rejects when none of status/assigneeId/priority are provided", async () => {
    await expect(updateTicketFor("t1", "user-1", {})).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects an invalid status", async () => {
    await expect(
      updateTicketFor("t1", "user-1", { status: "archived" }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rejects an invalid priority", async () => {
    await expect(
      updateTicketFor("t1", "user-1", { priority: "urgent" }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("turns a foreign-key violation (bad assigneeId) into a 400", async () => {
    ticketRepository.updateVisibleTo.mockRejectedValue({ code: "23503" });

    await expect(
      updateTicketFor("t1", "user-1", { assigneeId: "ghost-user" }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rethrows unrelated repository errors", async () => {
    const dbError = new Error("connection lost");
    ticketRepository.updateVisibleTo.mockRejectedValue(dbError);

    await expect(updateTicketFor("t1", "user-1", { status: "open" })).rejects.toBe(dbError);
  });

  it("throws a 404 when the repository returns null", async () => {
    ticketRepository.updateVisibleTo.mockResolvedValue(null);

    await expect(updateTicketFor("t1", "user-1", { status: "open" })).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });

  it("returns the updated ticket on success", async () => {
    ticketRepository.updateVisibleTo.mockResolvedValue({ id: "t1", status: "closed" });

    const result = await updateTicketFor("t1", "user-1", { status: "closed" });

    expect(result).toEqual({ id: "t1", status: "closed" });
  });
});
