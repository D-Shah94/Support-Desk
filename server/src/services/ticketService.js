import * as ticketRepository from "../repositories/ticketRepository.js";
import { AppError } from "../errors/AppError.js";
import { TICKET_PRIORITIES } from "../constants/index.js";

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
