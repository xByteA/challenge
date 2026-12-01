import { CancelBookingReqDto } from "../dto/request/cancelBooking.request.dto";
import { CancelBookingResDto } from "../dto/response/cancelBooking.response.dto";
import { IBookingRepository } from "../interfaces/IBookingRepository";

export class CancelBookingUseCase {
    constructor(private readonly bookingRepository: IBookingRepository) {}

    async execute(data: CancelBookingReqDto): Promise<CancelBookingResDto> {
        return this.bookingRepository.cancelBooking(data.bookingId);
    }
}
