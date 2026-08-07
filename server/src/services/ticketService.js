import * as ticketRepository from "../repositories/ticketRepository.js";
import { AppError } from "../errors/AppError.js";
import {
  TICKET_STATUSES,
  TICKET_PRIORITIES,
  MAX_TICKET_SUBJECT,
  MAX_TICKET_DESCRIPTION,
} from "../constants/index.js";

export async function listTicketsFor(userId) {
  return ticketRepository.findAllVisibleTo(userId);
}

export async function countOpenTicketsFor(userId) {
  return ticketRepository.countByStatusVisibleTo("open", userId);
}

export async function getTicketByIdFor(id, userId) {
  const ticket = await ticketRepository.findByIdVisibleTo(id, userId);

  if (!ticket) {
    throw AppError.notFound(`Ticket ${id} not found`);
  }

  return ticket;
}

// Unscoped — exists only for the /api/ready probe, never for a user's own question.
export async function countTickets() {
  return ticketRepository.countAll();
}

export async function createTicketFor(requesterId, { subject, description, priority }) {
  if (!subject || !subject.trim()) {
    throw AppError.validation("Subject is required");
  }
  if (subject.trim().length > MAX_TICKET_SUBJECT) {
    throw AppError.validation(`Subject must be at most ${MAX_TICKET_SUBJECT} characters`);
  }
  if (description !== undefined && description.length > MAX_TICKET_DESCRIPTION) {
    throw AppError.validation(`Description must be at most ${MAX_TICKET_DESCRIPTION} characters`);
  }
  if (priority !== undefined && !TICKET_PRIORITIES.includes(priority)) {
    throw AppError.validation(`Priority must be one of: ${TICKET_PRIORITIES.join(", ")}`);
  }

  return ticketRepository.create({
    subject: subject.trim(),
    description: description ?? "",
    priority: priority ?? "medium",
    requesterId,
  });
}

export async function updateTicketFor(id, userId, { status, assigneeId, priority }) {
  if (status === undefined && assigneeId === undefined && priority === undefined) {
    throw AppError.validation("Provide at least one of status, assigneeId, or priority to update");
  }
  if (status !== undefined && !TICKET_STATUSES.includes(status)) {
    throw AppError.validation(`Status must be one of: ${TICKET_STATUSES.join(", ")}`);
  }
  if (priority !== undefined && !TICKET_PRIORITIES.includes(priority)) {
    throw AppError.validation(`Priority must be one of: ${TICKET_PRIORITIES.join(", ")}`);
  }

  let ticket;
  try {
    ticket = await ticketRepository.updateVisibleTo(id, userId, { status, assigneeId, priority });
  } catch (err) {
    if (err.code === "23503") {
      throw AppError.validation("assignee not found");
    }
    throw err;
  }

  if (!ticket) {
    throw AppError.notFound(`Ticket ${id} not found`);
  }

  return ticket;
}
