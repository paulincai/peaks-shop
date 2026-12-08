import mongoose from "mongoose";

const ticketSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "tickets" },
);

// The ticket lists filter by owner (`user.sub` / `user.id`) and sort by newest
// (`_id`), so index those access paths instead of scanning the collection.
ticketSchema.index({ "user.sub": 1, _id: -1 });
ticketSchema.index({ "user.id": 1, _id: -1 });

const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);

export default Ticket;
