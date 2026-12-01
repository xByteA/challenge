import { Pool } from "pg";
import { BookingPort } from "../classes-module/application/ports/bookingPort";
import { CancelBookingUseCase } from "./application/use-cases/cancelBooking.usecase";
import { CreateBookingUseCase } from "./application/use-cases/createBooking.usecase";
import { GetBookingDetailsUseCase } from "./application/use-cases/getBookingDetails.usecase";
import { GetBookingDetailsService } from "./application/services/GetBookingDetails.service";
import { PostgresBookingRepository } from "./infrastructure/repositories/bookingRepository";
import { BookingController } from "./presentation/controllers/Booking.controller";
import { bookingRouter } from "./presentation/routes/Booking.route";

export const createBookingModule = (pool: Pool) => {
    const bookingRepository = new PostgresBookingRepository(pool);
    const bookingPort: BookingPort = new GetBookingDetailsService(bookingRepository);
    const createBookingUseCase = new CreateBookingUseCase(bookingRepository);
    const cancelBookingUseCase = new CancelBookingUseCase(bookingRepository);
    const getBookingDetailsUseCase = new GetBookingDetailsUseCase(bookingRepository);
    const bookingController = new BookingController(
        createBookingUseCase,
        cancelBookingUseCase,
        getBookingDetailsUseCase
    );
    const bookingApiRouter = bookingRouter(bookingController);

    return { bookingPort, bookingRouter: bookingApiRouter };
};
