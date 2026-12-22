import { describe, it, expect, vi, beforeEach } from "vitest";
import * as ticketRepository from "../repositories/ticketRepository.js";
import * as commentRepository from "../repositories/commentRepository.js";
import { listCommentsFor, createCommentFor } from "./commentService.js";

vi.mock("../repositories/ticketRepository.js");
vi.mock("../repositories/commentRepository.js");

beforeEach(() => {
  vi.resetAllMocks();
});

describe("listCommentsFor", () => {
  it("throws 404 when ticket is not visible to user", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue(null);

    await expect(listCommentsFor("t1", "u1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });

  it("returns comments for a visible ticket", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });
    commentRepository.findAllForTicket.mockResolvedValue([{ id: "c1", body: "Hello" }]);

    const result = await listCommentsFor("t1", "u1");

    expect(result).toEqual([{ id: "c1", body: "Hello" }]);
  });
});

describe("createCommentFor", () => {
  it("rejects blank comments", async () => {
    await expect(createCommentFor("t1", "u1", { body: "   " })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects comments over 5000 characters", async () => {
    await expect(
      createCommentFor("t1", "u1", { body: "a".repeat(5001) }),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("throws 404 when ticket is not visible", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue(null);

    await expect(createCommentFor("t1", "u1", { body: "Hi" })).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });

  it("trims and creates a comment on a visible ticket", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });
    commentRepository.create.mockResolvedValue({ id: "c1", body: "Fixed it!" });

    const created = await createCommentFor("t1", "u1", { body: "  Fixed it!  " });

    expect(commentRepository.create).toHaveBeenCalledWith({
      ticketId: "t1",
      authorId: "u1",
      body: "Fixed it!",
    });
    expect(created).toEqual({ id: "c1", body: "Fixed it!" });
  });
});
