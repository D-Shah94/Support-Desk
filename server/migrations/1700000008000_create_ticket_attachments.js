export const up = (pgm) => {
  pgm.createTable("ticket_attachments", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    ticket_id: {
      type: "uuid",
      notNull: true,
      references: "tickets",
      onDelete: "CASCADE",
    },
    uploader_id: {
      type: "uuid",
      notNull: true,
      references: "users",
      onDelete: "CASCADE",
    },
    filename: {
      type: "text",
      notNull: true,
    },
    mime_type: {
      type: "text",
      notNull: true,
    },
    size_bytes: {
      type: "integer",
      notNull: true,
    },
    data: {
      type: "bytea",
      notNull: true,
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.addConstraint("ticket_attachments", "ticket_attachments_size_bounds", {
    check: "size_bytes > 0 AND size_bytes <= 5242880",
  });
  pgm.createIndex("ticket_attachments", ["ticket_id", "created_at"]);
};

export const down = (pgm) => {
  pgm.dropTable("ticket_attachments");
};
