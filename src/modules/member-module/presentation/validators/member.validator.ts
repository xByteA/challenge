import { Request, Response, NextFunction } from "express";
import { AppError } from "../../../../shared/errors/appError";


// this is a validation function used as a middleware in create member API
export const validateCreateMember = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
const { id, name, membership_expires_at } = req.body ?? {};
    if (
        typeof id !== "string" ||
        !id.trim() ||
        typeof name !== "string" ||
        !name.trim() ||
        typeof membership_expires_at !== "string" ||
        !isValidUtcTimestamp(membership_expires_at)
    ) {
        return next(new AppError("invalid_request","Invalid member data",400));
    }

    next();
};

export const validateUpdateMembership = (req: Request, res: Response, next: NextFunction) => {
    const { membership_expires_at } = req.body ?? {};

    if (typeof membership_expires_at !== "string" ||
        !isValidUtcTimestamp(membership_expires_at)) {
        return next(new AppError("invalid_request","Invalid membership expiration date",400));
    }
    next();
};

//  this function take timestamp value, validate it and return true if a date is a string value in ISO format
function isValidUtcTimestamp(value: string): boolean {
    const pattern =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

    if (!pattern.test(value)) return false;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return false;

    const normalizedValue = value.replace(
        /Z$/,
        value.includes(".") ? "Z" : ".000Z"
    );

    return date.toISOString() === normalizedValue;
}