export const up = (pgm) => {
  pgm.createTable("ticket_comments", {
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
    author_id: {
      type: "uuid",
      notNull: true,
      references: "users",
      onDelete: "CASCADE",
    },
    body: {
      type: "text",
      notNull: true,
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });

  pgm.addConstraint("ticket_comments", "ticket_comments_body_not_blank", {
    check: "length(trim(body)) > 0",
  });
  pgm.createIndex("ticket_comments", ["ticket_id", "created_at"]);
};

export const down = (pgm) => {
  pgm.dropTable("ticket_comments");
};
