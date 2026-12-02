import { Request, Response } from "express";
import httpError from "http-errors";
import { uploadToS3 } from "../../services/storage/s3.service";

export default {
 
  uploadImages: async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        throw httpError.BadRequest(
          "Please attach at least one image file under the 'images' field"
        );
      }

      const uploadedFiles = await Promise.all(
        files.map(async (file) => {
          const { key, url } = await uploadToS3(file, "products");
          return {
            key,
            url,
            mimetype: file.mimetype,
            size_bytes: file.size,
          };
        })
      );

      return res.status(201).json({
        status: true,
        message: `${uploadedFiles.length} image(s) uploaded to S3 successfully`,
        data: uploadedFiles,
      });
    } catch (error: any) {
      return res.status(error.status || 500).json({
        status: false,
        message: error.message || "S3 image upload failed",
      });
    }
  },
};