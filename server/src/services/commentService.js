import * as ticketRepository from "../repositories/ticketRepository.js";
import * as commentRepository from "../repositories/commentRepository.js";
import { AppError } from "../errors/AppError.js";
import { MAX_COMMENT_BODY } from "../constants/index.js";

async function assertTicketVisible(ticketId, userId) {
  const ticket = await ticketRepository.findByIdVisibleTo(ticketId, userId);
  if (!ticket) {
    throw AppError.notFound(`Ticket ${ticketId} not found`);
  }
  return ticket;
}

export async function listCommentsFor(ticketId, userId) {
  await assertTicketVisible(ticketId, userId);
  return commentRepository.findAllForTicket(ticketId);
}

export async function createCommentFor(ticketId, userId, { body } = {}) {
  if (typeof body !== "string" || !body.trim()) {
    throw AppError.validation("Comment text is required");
  }
  const trimmed = body.trim();
  if (trimmed.length > MAX_COMMENT_BODY) {
    throw AppError.validation(`Comment must be at most ${MAX_COMMENT_BODY} characters`);
  }

  await assertTicketVisible(ticketId, userId);
  return commentRepository.create({
    ticketId,
    authorId: userId,
    body: trimmed,
  });
}
