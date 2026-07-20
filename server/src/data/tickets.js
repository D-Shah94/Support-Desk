// In-memory sample support tickets. No database — this array lives for the
// lifetime of the server process.
export const tickets = [
  {
    id: 1,
    subject: "Cannot log in to my account",
    status: "open",
    priority: "high",
    requester: "alice@example.com",
  },
  {
    id: 2,
    subject: "Billing charge looks incorrect",
    status: "pending",
    priority: "medium",
    requester: "bob@example.com",
  },
  {
    id: 3,
    subject: "How do I export my data?",
    status: "open",
    priority: "low",
    requester: "carol@example.com",
  },
];
