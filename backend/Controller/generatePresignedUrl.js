import { PutObjectCommand ,GetObjectCommand} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { v4 as uuid } from "uuid";
import path from "path";
import { s3 } from "../Config/s3.js";

const allowedTypes = [

  "image/jpeg","image/png","image/webp","image/gif", "image/svg+xml",

  "application/pdf",

  "application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document",

 
  "application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",


  "application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation",

  "text/plain", "text/csv",

  "application/zip","application/x-rar-compressed","application/x-7z-compressed",

  "audio/mpeg","audio/wav","audio/ogg","audio/webm",
  "video/mp4","video/webm","video/quicktime",
];

export const getProfileUploadUrl = async (req, res, next) => {
  try {
    const { fileName, fileType } = req.body;
    const userId = req.user.id;

    if (!fileName || !fileType) {
      return res.status(400).json({
        success: false,
        message: "File name and file type are required.",
      });
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(fileType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid image type.",
      });
    }

    const extension = path.extname(fileName);

    const key = `users/${userId}/profile/${uuid()}-${Date.now()}${extension}`;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      ContentType: fileType,
    });

    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: 300,
    });

    const imageUrl = `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    return res.status(200).json({
      success: true,
      uploadUrl,
      key,
    });
  } catch (error) {
    next(error);
  }
};

export const getProfileImageUrl = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select("profileKey");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (!user.profileKey) {
      return res.status(200).json({
        success: true,
        profileImageUrl: null,
      });
    }

    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: user.profileKey,
    });

    const profileImageUrl = await getSignedUrl(s3, command, {
      expiresIn: 3600, 
    });

    return res.status(200).json({
      success: true,
      profileImageUrl,
    });
  } catch (error) {
    next(error);
  }
};

export const getSignedProfileImageUrl = async (profileKey) => {
  if (!profileKey) return null;

  const command = new GetObjectCommand({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: profileKey,
  });

  return getSignedUrl(s3, command, {
    expiresIn: 3600,
  });
};


export const getUploadFileUrl = async (req, res, next) => {
  try {
    const { fileName, fileType } = req.body;
    const userId = req.user.id;

    if (!fileName || !fileType) {
      return res.status(400).json({
        success: false,
        message: "File name and file type are required.",
      });
    }

    if (!allowedTypes.includes(fileType)) {
      return res.status(400).json({
        success: false,
        message: "File type is not allowed.",
      });
    }

    const extension = path.extname(fileName);

    const key = `users/${userId}/messages/${uuid()}-${Date.now()}${extension}`;

    const command = new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      ContentType: fileType,
    });

    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: 300,
    });

   return res.status(200).json({
  success: true,
  data: {
    uploadUrl,
    key,
  },
});
  } catch (error) {
    next(error);
  }
};

export const getFileUrl = async (req, res, next) => {
  try {
    const { key } = req.body;

    if (!key) {
      return res.status(400).json({
        success: false,
        message: "File key is required.",
      });
    }

    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
    });

    const fileUrl = await getSignedUrl(s3, command, {
      expiresIn: 3600,
    });

    return res.status(200).json({
      success: true,
      fileUrl,
    });
  } catch (error) {
    next(error);
  }
};