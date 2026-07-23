import { tickets } from "../data/tickets.js";

export function listTickets(req, res) {
  res.status(200).json(tickets);
}
