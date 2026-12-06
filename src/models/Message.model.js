import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {},
  { strict: false, versionKey: false, collection: "messages" },
);

const Message =
  mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;
