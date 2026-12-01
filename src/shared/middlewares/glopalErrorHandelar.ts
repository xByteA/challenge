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

    return res.status(500).json({
        error: {
        code: "internal_server_error",
        message: "Internal server error",
        },
    });
    };