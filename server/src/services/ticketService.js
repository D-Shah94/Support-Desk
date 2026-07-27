import { tickets } from "../data/tickets.js";
import { AppError } from "../errors/AppError.js";

export function listTickets() {
  return tickets;
}

export function countTickets() {
  return tickets.length;
}

export function getTicketById(id) {
  const numericId = Number(id);
  const ticket = tickets.find((t) => t.id === numericId);

  if (!ticket) {
    throw AppError.notFound(`Ticket ${id} not found`);
  }

  return ticket;
}
