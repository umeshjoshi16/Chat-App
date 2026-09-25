import { User } from "../Model/user.js";
import Group from "../Model/group.js";
import Message from "../Model/message.js";
import { s3 } from "../Config/s3.js";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getIO } from "../socket.js";

export const createGroup = async (req, res, next) => {
  try {
    const { name, members } = req.body;
    const creatorId = req.user.id;

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Group name is required",
      });
    }

    const uniqueMembers = [
      ...new Set(members.map((id) => id.toString())),
    ];

    if (!uniqueMembers.includes(creatorId.toString())) {
      uniqueMembers.push(creatorId.toString());
    }

    const users = await User.find({
      _id: { $in: uniqueMembers },
    }).select("_id");

    if (users.length !== uniqueMembers.length) {
      return res.status(400).json({
        success: false,
        message: "One or more users do not exist",
      });
    }

    const group = await Group.create({
      name: name.trim(),
      members: uniqueMembers,
      admin: [creatorId],
      createdBy: creatorId,
    });

    return res.status(201).json({
      success: true,
      message: "Group created successfully",
      group,
    });
  } catch (error) {
    next(error);
  }
};

export const getGroups = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const groups = await Group.find({
      members: userId,
    })
      .populate("members", "_id fullName username profileKey")
      .populate("admin", "_id fullName username profileKey")
      .populate("createdBy", "_id fullName username profileKey")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      groups,
    });
  } catch (error) {
    next(error);
  }
};

export const sendGroupMessage = async (req, res, next) => {
  try {
    const senderId = req.user.id;

    const {
      groupId,
      message = "",
      messageType = "text",
      media = null,
    } = req.body;

    if (!groupId) {
      return res.status(400).json({
        success: false,
        message: "Group is required",
      });
    }

    if (!["text", "image", "file"].includes(messageType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message type",
      });
    }

    if (messageType === "text" && !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty",
      });
    }

    if (
      (messageType === "image" || messageType === "file") &&
      !media?.key
    ) {
      return res.status(400).json({
        success: false,
        message: "File or image is required",
      });
    }

    if (
      media?.key &&
      !media.key.startsWith(`users/${senderId}/messages/`)
    ) {
      return res.status(403).json({
        success: false,
        message: "Invalid media file",
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: "Group not found" });
    }

    if (!group.members.map(String).includes(senderId.toString())) {
      return res.status(403).json({ success: false, message: "Not a member of this group" });
    }

    const newMessage = await Message.create({
      sender: senderId,
      group: groupId,
      message: message.trim(),
      messageType,
      media,
    });

    const populatedMessage = await Message.findById(newMessage._id).populate(
      "sender",
      "fullName username profileImageUrl"
    );

    const messageData = populatedMessage.toObject();

    if (messageData.media?.key) {
      const command = new GetObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME,
        Key: messageData.media.key,
      });

      messageData.media.url = await getSignedUrl(s3, command, {
        expiresIn: 3600,
      });
    }

    const io = getIO();
    io.to(`group:${groupId}`).emit("new_group_message", messageData);

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: messageData,
    });
  } catch (error) {
    next(error);
  }
};

export const getGroupMessages = async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    if (!groupId) {
      return res.status(400).json({
        success: false,
        message: "Group ID is required",
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: "Group not found" });
    }

    if (!group.members.map(String).includes(userId.toString())) {
      return res.status(403).json({ success: false, message: "Not a member of this group" });
    }

    const messages = await Message.find({ group: groupId })
      .populate("sender", "fullName username profileImageUrl")
      .sort({ createdAt: 1 });

    const messagesWithUrls = await Promise.all(
      messages.map(async (message) => {
        const messageData = message.toObject();

        if (messageData.media?.key) {
          const command = new GetObjectCommand({
            Bucket: process.env.S3_BUCKET_NAME,
            Key: messageData.media.key,
          });

          messageData.media.url = await getSignedUrl(s3, command, {
            expiresIn: 3600,
          });
        }

        return messageData;
      })
    );

    return res.status(200).json({
      success: true,
      messages: messagesWithUrls,
    });
  } catch (error) {
    next(error);
  }
};