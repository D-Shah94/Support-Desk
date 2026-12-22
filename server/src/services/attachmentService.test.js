import { describe, it, expect, vi, beforeEach } from "vitest";
import * as ticketRepository from "../repositories/ticketRepository.js";
import * as attachmentRepository from "../repositories/attachmentRepository.js";
import {
  listAttachmentsFor,
  createAttachmentFor,
  getAttachmentDataFor,
  deleteAttachmentFor,
} from "./attachmentService.js";

vi.mock("../repositories/ticketRepository.js");
vi.mock("../repositories/attachmentRepository.js");

// Minimal valid 1x1 PNG file in base64
const VALID_PNG_BASE64 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("listAttachmentsFor", () => {
  it("throws 404 when ticket is not visible", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue(null);

    await expect(listAttachmentsFor("t1", "u1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });
});

describe("createAttachmentFor", () => {
  it("rejects unsupported mime types", async () => {
    await expect(
      createAttachmentFor("t1", "u1", {
        filename: "script.svg",
        mimeType: "image/svg+xml",
        dataBase64: "PHN2Zz48L3N2Zz4=",
      }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("rejects spoofed mime type whose bytes do not match image magic header", async () => {
    await expect(
      createAttachmentFor("t1", "u1", {
        filename: "fake.png",
        mimeType: "image/png",
        dataBase64: Buffer.from("not-really-a-png").toString("base64"),
      }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("enforces the max attachments per ticket limit", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });
    attachmentRepository.countForTicket.mockResolvedValue(5);

    await expect(
      createAttachmentFor("t1", "u1", {
        filename: "shot.png",
        mimeType: "image/png",
        dataBase64: VALID_PNG_BASE64,
      }),
    ).rejects.toMatchObject({ status: 400, code: "VALIDATION" });
  });

  it("validates, sanitizes filename, and saves a valid PNG attachment", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });
    attachmentRepository.countForTicket.mockResolvedValue(0);
    attachmentRepository.create.mockResolvedValue({ id: "a1", filename: "error.png" });

    const created = await createAttachmentFor("t1", "u1", {
      filename: "../error.png",
      mimeType: "image/png",
      dataBase64: VALID_PNG_BASE64,
    });

    expect(attachmentRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ticketId: "t1",
        uploaderId: "u1",
        filename: ".._error.png",
        mimeType: "image/png",
      }),
    );
    expect(created).toEqual({ id: "a1", filename: "error.png" });
  });
});

describe("getAttachmentDataFor & deleteAttachmentFor", () => {
  it("throws 404 when attachment does not exist", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });
    attachmentRepository.findDataByIdForTicket.mockResolvedValue(null);

    await expect(getAttachmentDataFor("t1", "missing", "u1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });

  it("throws 404 when deleting a non-existent attachment", async () => {
    ticketRepository.findByIdVisibleTo.mockResolvedValue({ id: "t1" });
    attachmentRepository.deleteByIdForTicket.mockResolvedValue(false);

    await expect(deleteAttachmentFor("t1", "missing", "u1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });
});
