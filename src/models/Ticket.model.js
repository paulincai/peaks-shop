import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "tickets" },
);

const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);

export default Ticket;
