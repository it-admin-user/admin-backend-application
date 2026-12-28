import type { RequestHandler } from "express";
import * as v from "valibot";

type ValidationTarget = "body" | "query" | "params";

const validateTarget = (schema: v.GenericSchema, target: ValidationTarget): RequestHandler => {
  return (req, res, next) => {
    const result = v.safeParse(schema, req[target]);
    console.log("result", result);
    if (!result.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.issues.map((issue) => ({
          field: issue.path
            ?.map((item) => item.key)
            .filter((key) => key !== undefined)
            .join("."),
          message: issue.message,
        })),
      });
      return;
    }

    if (target === "body") {
      req.body = result.output;
    } else {
      res.locals[target] = result.output;
    }

    next();
  };
};

export const validate = (schema: v.GenericSchema): RequestHandler => validateTarget(schema, "body");
export const validateQuery = (schema: v.GenericSchema): RequestHandler =>
  validateTarget(schema, "query");
export const validateParams = (schema: v.GenericSchema): RequestHandler =>
  validateTarget(schema, "params");
