import { AppError } from "../../../../shared/errors/appError";
import { GetBookingDetailsReqDto } from "../dto/request/getBookingDetails.request.dto";
import { GetBookingDetailsResDto } from "../dto/response/getBookingDetails.response.dto";
import { IBookingRepository } from "../interfaces/IBookingRepository";

export class GetBookingDetailsUseCase {
    constructor(private readonly bookingRepository: IBookingRepository) {}

    async execute(data: GetBookingDetailsReqDto): Promise<GetBookingDetailsResDto> {
        const booking = await this.bookingRepository.findBookingById(data.bookingId);
        if (!booking) {
            throw new AppError(
                "booking_not_found",
                `Booking ${data.bookingId} does not exist`,
                404
            );
        }

        return booking;
    }
}
