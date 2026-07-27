import { tickets } from "../data/tickets.js";
import { ApiError } from "../errors/ApiError.js";

export function listTickets(req, res) {
  res.status(200).json(tickets);
}

export function getTicketById(req, res) {
  const id = Number(req.params.id);
  const ticket = tickets.find((t) => t.id === id);

  if (!ticket) {
    throw new ApiError(404, "Ticket not found");
  }

  res.status(200).json(ticket);
}
