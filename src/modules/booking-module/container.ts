import { Pool } from "pg";
import { BookingPort } from "../classes-module/application/ports/bookingPort";
import { GetBookingDetailsService } from "./application/services/GetBookingDetails.service";
import { PostgresBookingRepository } from "./infrastructure/repositories/bookingRepository";

export const createBookingModule = (pool: Pool) => {
    const bookingRepository = new PostgresBookingRepository(pool);
    const bookingPort: BookingPort = new GetBookingDetailsService(bookingRepository);

    return { bookingPort };
};
