import * as ticketRepository from "../repositories/ticketRepository.js";
import * as attachmentRepository from "../repositories/attachmentRepository.js";
import { AppError } from "../errors/AppError.js";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENT_FILENAME,
  MAX_ATTACHMENTS_PER_TICKET,
} from "../constants/index.js";

async function assertTicketVisible(ticketId, userId) {
  const ticket = await ticketRepository.findByIdVisibleTo(ticketId, userId);
  if (!ticket) {
    throw AppError.notFound(`Ticket ${ticketId} not found`);
  }
  return ticket;
}

function sanitizeFilename(raw, mimeType) {
  const fallbackExt = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : mimeType === "image/gif" ? "gif" : "jpg";
  if (typeof raw !== "string" || !raw.trim()) {
    return `screenshot.${fallbackExt}`;
  }
  const base = raw
    .trim()
    .replace(/[/\\]/g, "_")
    .replace(/[^\w.\- ()]/g, "")
    .slice(0, MAX_ATTACHMENT_FILENAME);
  return base || `screenshot.${fallbackExt}`;
}

function hasValidImageSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/gif") {
    const header = buffer.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function decodeBase64Payload(raw, declaredMime) {
  if (typeof raw !== "string" || !raw.trim()) {
    throw AppError.validation("Image data is required");
  }

  let mimeType = declaredMime;
  let base64 = raw.trim();

  const dataUrlMatch = /^data:([^;]+);base64,(.+)$/s.exec(base64);
  if (dataUrlMatch) {
    mimeType = mimeType || dataUrlMatch[1];
    base64 = dataUrlMatch[2];
  }

  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(mimeType)) {
    throw AppError.validation(
      `Unsupported image format. Allowed types: ${ALLOWED_ATTACHMENT_MIME_TYPES.join(", ")}`,
    );
  }

  const buffer = Buffer.from(base64, "base64");
  if (buffer.length === 0) {
    throw AppError.validation("Image file is empty");
  }
  if (buffer.length > MAX_ATTACHMENT_BYTES) {
    throw AppError.validation("Image must be 5 MB or smaller");
  }
  if (!hasValidImageSignature(buffer, mimeType)) {
    throw AppError.validation("Uploaded file does not match the declared image format");
  }

  return { mimeType, buffer };
}

export async function listAttachmentsFor(ticketId, userId) {
  await assertTicketVisible(ticketId, userId);
  return attachmentRepository.findAllForTicket(ticketId);
}

export async function createAttachmentFor(
  ticketId,
  userId,
  { filename, mimeType, dataBase64 } = {},
) {
  const { mimeType: resolvedMime, buffer } = decodeBase64Payload(dataBase64, mimeType);
  const safeName = sanitizeFilename(filename, resolvedMime);

  await assertTicketVisible(ticketId, userId);

  const existingCount = await attachmentRepository.countForTicket(ticketId);
  if (existingCount >= MAX_ATTACHMENTS_PER_TICKET) {
    throw AppError.validation(
      `A ticket can have at most ${MAX_ATTACHMENTS_PER_TICKET} attachments`,
    );
  }

  return attachmentRepository.create({
    ticketId,
    uploaderId: userId,
    filename: safeName,
    mimeType: resolvedMime,
    sizeBytes: buffer.length,
    data: buffer,
  });
}

export async function getAttachmentDataFor(ticketId, attachmentId, userId) {
  await assertTicketVisible(ticketId, userId);
  const attachment = await attachmentRepository.findDataByIdForTicket(ticketId, attachmentId);
  if (!attachment) {
    throw AppError.notFound(`Attachment ${attachmentId} not found`);
  }
  return attachment;
}

export async function deleteAttachmentFor(ticketId, attachmentId, userId) {
  await assertTicketVisible(ticketId, userId);
  const removed = await attachmentRepository.deleteByIdForTicket(ticketId, attachmentId);
  if (!removed) {
    throw AppError.notFound(`Attachment ${attachmentId} not found`);
  }
}
