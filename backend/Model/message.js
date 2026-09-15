import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    message: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },

    seen: {
      type: Boolean,
      default: false,
    },

    messageType: {
      type: String,
      enum: ["text", "image", "file"],
      default: "text",
    },

    media: {
      type: {
        key: {
          type: String,
          required: true,
        },

        fileName: {
          type: String,
          required: true,
        },

        fileType: {
          type: String,
          required: true,
        },

        fileSize: {
          type: Number,
          required: true,
        },
      },
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({
  sender: 1,
  receiver: 1,
  createdAt: 1,
});

export default mongoose.model("Message", messageSchema);