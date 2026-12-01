import { BookingPort } from "../../../classes-module/application/ports/bookingPort";
import { IBookingRepository } from "../interfaces/IBookingRepository";

export class GetBookingDetailsService implements BookingPort {
    constructor(private readonly bookingRepository: IBookingRepository) {}

    getBookingDetails(classId: string) {
        return this.bookingRepository.getBookingDetails(classId);
    }
}