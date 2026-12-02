import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import crypto from "crypto";
import path from "path";

const REGION = process.env.AWS_BUCKET_REGION || "ap-south-1";
const ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY || "";
const SECRET_ACCESS_KEY = process.env.AWS_SECRET_KEY || "";
const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || "";

export const s3Client = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: ACCESS_KEY_ID,
    secretAccessKey: SECRET_ACCESS_KEY,
  },
});

export const uploadToS3 = async (
  file: Express.Multer.File,
  folder: string = "products"
): Promise<{ key: string; url: string }> => {
  if (!BUCKET_NAME) {
    throw new Error("AWS_S3_BUCKET_NAME is not configured in .env");
  }

  const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
  const key = `${folder}/${crypto.randomUUID()}${ext}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    })
  );

  const url = `https://${BUCKET_NAME}.s3.${REGION}.amazonaws.com/${key}`;
  return { key, url };
};

export const deleteFromS3 = async (key: string): Promise<void> => {
  if (!BUCKET_NAME || !key) return;
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      })
    );
  } catch (err: any) {
    console.error("[S3] deleteFromS3 error:", err.message);
  }
};