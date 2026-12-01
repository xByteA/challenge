
import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { AppError } from "../../../../shared/errors/appError";

const createClassSchema = z.object({
    id: z.string().trim().min(1),
    name: z.string().trim().min(1),
    capacity: z.number().int().positive(),
    starts_at: z.string().datetime({ offset: false })
});

const getClassDetailsSchema= z.object({
    classId: z.string().trim().min(1)
})

export const validateCreateClass = (req: Request, res: Response, next: NextFunction) => {
    const result = createClassSchema.safeParse(req.body ?? {});

    if (!result.success) {
        return next(
            new AppError("invalid_request", "Invalid class data",400));
    }

    req.body = result.data;
    next();
};


export const validategetClassDetails= (req: Request, res: Response, next: NextFunction) => {
    const result = getClassDetailsSchema.safeParse(req.params ?? {});

    if (!result.success) {
        return next(
            new AppError("invalid_request", "Invalid class data",400));
    }

    req.params = result.data;
    next();
};
