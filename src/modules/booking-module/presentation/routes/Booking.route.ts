import { Router } from "express";
import { BookingController } from "../controllers/Booking.controller";
import * as V from "../validators/booking.validator";

export const bookingRouter = (controller: BookingController) => {
    const router = Router();

    router.post(
        "/classes/:classId/bookings",
        V.validateCreateBooking,
        controller.createBooking
    );
    router.delete(
        "/bookings/:bookingId",
        V.validateBookingId,
        controller.cancelBooking
    );
    router.get(
        "/bookings/:bookingId",
        V.validateBookingId,
        controller.getBooking
    );

    return router;
};
