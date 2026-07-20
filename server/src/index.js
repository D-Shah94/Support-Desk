import express from "express";
import cors from "cors";
import ticketsRouter from "./routes/tickets.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/tickets", ticketsRouter);

app.listen(PORT, () => {
  console.log(`Support-desk API listening on http://localhost:${PORT}`);
});
