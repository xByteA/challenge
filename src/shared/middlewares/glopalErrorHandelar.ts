import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/appError";

export const GlopalErrorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
        error: {
            code: err.code,
            message: err.message,
        },
        });
    }

    if ("type" in err && err.type === "entity.parse.failed") {
        return res.status(400).json({
            error: {
                code: "invalid_request",
                message: "Invalid JSON request body",
            },
        });
    }

    return res.status(500).json({
        error: {
        code: "internal_server_error",
        message: "Internal server error",
        },
    });
    };