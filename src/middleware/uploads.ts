import multer from "multer";
import httpError from "http-errors";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const uploadProductImages = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per image
    files: 5, // Max 5 images per request
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        httpError.BadRequest(
          "Invalid file type. Only JPEG, PNG, and WEBP images are allowed."
        ) as any
      );
    }
    cb(null, true);
  },
});