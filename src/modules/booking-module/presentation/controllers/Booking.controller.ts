import { NextFunction, Request, Response } from "express";
import { AppError } from "../../../../shared/errors/appError";
import { CancelBookingUseCase } from "../../application/use-cases/cancelBooking.usecase";
import { CreateBookingUseCase } from "../../application/use-cases/createBooking.usecase";
import { GetBookingDetailsUseCase } from "../../application/use-cases/getBookingDetails.usecase";

export class BookingController {
    constructor(
        private readonly createBookingUseCase: CreateBookingUseCase,
        private readonly cancelBookingUseCase: CancelBookingUseCase,
        private readonly getBookingDetailsUseCase: GetBookingDetailsUseCase
    ) {}

    createBooking = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const idempotencyKey = req.get("Idempotency-Key");
            if (!idempotencyKey) {
                throw new AppError("invalid_request", "Idempotency-Key is required", 400);
            }

            const result = await this.createBookingUseCase.execute({
                classId: req.params.classId as string,
                memberId: req.body.member_id,
                idempotencyKey: idempotencyKey.trim(),
            });
            res.status(result.statusCode).json(result.body);
        } catch (error) {
            next(error);
        }
    };

    cancelBooking = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const result = await this.cancelBookingUseCase.execute({
                bookingId: req.params.bookingId as string,
            });
            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    };

    getBooking = async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const booking = await this.getBookingDetailsUseCase.execute({
                bookingId: req.params.bookingId as string,
            });
            res.status(200).json(booking);
        } catch (error) {
            next(error);
        }
    };
}
