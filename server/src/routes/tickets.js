import { Router } from "express";
import {
  listTicketsFor,
  countOpenTicketsFor,
  getTicketByIdFor,
  createTicketFor,
  updateTicketFor,
} from "../services/ticketService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    res.json(await listTicketsFor(req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    res.status(201).json(await createTicketFor(req.user.id, req.body));
  } catch (err) {
    next(err);
  }
});

// Must come before "/:id" — Express matches routes in registration order, and "/:id"
// matches any single path segment, so "/count" would otherwise be parsed as id = "count".
router.get("/count", async (req, res, next) => {
  try {
    res.json({ count: await countOpenTicketsFor(req.user.id) });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getTicketByIdFor(req.params.id, req.user.id));
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    res.json(await updateTicketFor(req.params.id, req.user.id, req.body));
  } catch (err) {
    next(err);
  }
});

export default router;
