import * as ticketRepository from "../repositories/ticketRepository.js";
import { AppError } from "../errors/AppError.js";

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
