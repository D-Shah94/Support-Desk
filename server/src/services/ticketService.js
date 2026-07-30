import { findAll, findById, countAll, countByStatus } from "../repositories/ticketRepository.js";
import { AppError } from "../errors/AppError.js";

export async function listTickets() {
  return findAll();
}

export async function countTickets() {
  return countAll();
}

export async function countOpenTickets() {
  return countByStatus("open");
}

export async function getTicketById(id) {
  const ticket = await findById(id);

  if (!ticket) {
    throw AppError.notFound(`Ticket ${id} not found`);
  }

  return ticket;
}
