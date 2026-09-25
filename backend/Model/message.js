import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // DM messages only
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Group messages only
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      default: null,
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

// Ensure exactly one of receiver/group is set
messageSchema.pre("validate", function () {
  if (!this.receiver && !this.group) {
    throw new Error("Message must have either a receiver or a group");
  }

  if (this.receiver && this.group) {
    throw new Error("Message cannot have both a receiver and a group");
  }
});

messageSchema.index({
  sender: 1,
  receiver: 1,
  createdAt: 1,
});

messageSchema.index({
  group: 1,
  createdAt: 1,
});

export default mongoose.model("Message", messageSchema);