// In-memory sample support tickets. No database — this array lives for the
// lifetime of the server process.
export const tickets = [
  {
    id: 1,
    subject: "Cannot log in to my account",
    status: "open",
    priority: "high",
    requester: "alice@example.com",
    description:
      "I keep getting an 'invalid credentials' error even after resetting my password twice. This started yesterday afternoon.",
  },
  {
    id: 2,
    subject: "Billing charge looks incorrect",
    status: "pending",
    priority: "medium",
    requester: "bob@example.com",
    description:
      "My last invoice shows two charges for the same monthly plan. Can someone confirm whether I was double-billed?",
  },
  {
    id: 3,
    subject: "How do I export my data?",
    status: "open",
    priority: "low",
    requester: "carol@example.com",
    description:
      "I'd like to download a copy of all my account data before switching plans. Is there a self-serve export option?",
  },
];
