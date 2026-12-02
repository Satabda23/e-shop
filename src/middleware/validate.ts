import { NextFunction, Request, Response } from "express";
import { ZodSchema, ZodError } from "zod";

export const validateBody =
  (schema: ZodSchema) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body || {});
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        }));

        return res.status(400).json({
          status: false,
          message: "Validation failed",
          errors,
        });
      }
      next(error);
    }
  };