import { Router } from "express";
import {
  listTicketsFor,
  countOpenTicketsFor,
  getTicketByIdFor,
  createTicketFor,
  updateTicketFor,
} from "../services/ticketService.js";
import { listCommentsFor, createCommentFor } from "../services/commentService.js";
import {
  listAttachmentsFor,
  createAttachmentFor,
  getAttachmentDataFor,
  deleteAttachmentFor,
} from "../services/attachmentService.js";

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

router.get("/:id/comments", async (req, res, next) => {
  try {
    res.json(await listCommentsFor(req.params.id, req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post("/:id/comments", async (req, res, next) => {
  try {
    res.status(201).json(await createCommentFor(req.params.id, req.user.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.get("/:id/attachments", async (req, res, next) => {
  try {
    res.json(await listAttachmentsFor(req.params.id, req.user.id));
  } catch (err) {
    next(err);
  }
});

router.post("/:id/attachments", async (req, res, next) => {
  try {
    res.status(201).json(await createAttachmentFor(req.params.id, req.user.id, req.body));
  } catch (err) {
    next(err);
  }
});

router.get("/:id/attachments/:attachmentId", async (req, res, next) => {
  try {
    const file = await getAttachmentDataFor(
      req.params.id,
      req.params.attachmentId,
      req.user.id,
    );
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${file.filename.replace(/"/g, "")}"`,
    );
    res.send(file.data);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id/attachments/:attachmentId", async (req, res, next) => {
  try {
    await deleteAttachmentFor(req.params.id, req.params.attachmentId, req.user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
