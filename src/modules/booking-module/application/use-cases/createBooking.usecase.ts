import { CreateBookingReqDto } from "../dto/request/createBooking.request.dto";
import { CreateBookingResultDto } from "../dto/response/createBooking.response.dto";
import { IBookingRepository } from "../interfaces/IBookingRepository";

export class CreateBookingUseCase {
    constructor(private readonly bookingRepository: IBookingRepository) {}

    async execute(data: CreateBookingReqDto): Promise<CreateBookingResultDto> {
        return this.bookingRepository.createBooking(data);
    }
}
