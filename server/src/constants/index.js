export const TICKET_STATUSES = ["open", "pending", "closed"];

export const TICKET_PRIORITIES = ["low", "medium", "high"];

export const ERROR_CODES = {
  NOT_FOUND: "NOT_FOUND",
  VALIDATION: "VALIDATION",
  INTERNAL: "INTERNAL",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
};

export const DEMO_PASSWORD = "password123";

export const MAX_TICKET_SUBJECT = 200;
export const MAX_TICKET_DESCRIPTION = 5000;
export const MAX_USER_NAME = 200;
export const MAX_COMMENT_BODY = 5000;
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_TICKET = 5;
export const MAX_ATTACHMENT_FILENAME = 255;
export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];
