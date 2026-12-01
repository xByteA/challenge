import { NextFunction, Request, Response } from "express";
import { AppError } from "../../../../shared/errors/appError";

export const validateCreateBooking = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const memberId = req.body?.member_id;
    const idempotencyKey = req.get("Idempotency-Key");

    if (
        typeof memberId !== "string" ||
        !memberId.trim() ||
        typeof idempotencyKey !== "string" ||
        !idempotencyKey.trim()
    ) {
        return next(new AppError("invalid_request", "Invalid booking data", 400));
    }

    req.body = { member_id: memberId.trim() };
    next();
};

export const validateBookingId = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (typeof req.params.bookingId !== "string" || !req.params.bookingId.trim()) {
        return next(new AppError("invalid_request", "Invalid booking ID", 400));
    }

    next();
};
