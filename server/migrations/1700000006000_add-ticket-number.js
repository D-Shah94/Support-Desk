export const up = (pgm) => {
  pgm.sql(`
    CREATE SEQUENCE IF NOT EXISTS tickets_ticket_number_seq START 1001;
    ALTER TABLE tickets
      ADD COLUMN ticket_number integer NOT NULL DEFAULT nextval('tickets_ticket_number_seq');
    ALTER SEQUENCE tickets_ticket_number_seq OWNED BY tickets.ticket_number;
    CREATE UNIQUE INDEX tickets_ticket_number_idx ON tickets (ticket_number);
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS tickets_ticket_number_idx;
    ALTER TABLE tickets DROP COLUMN IF EXISTS ticket_number;
    DROP SEQUENCE IF EXISTS tickets_ticket_number_seq;
  `);
};
