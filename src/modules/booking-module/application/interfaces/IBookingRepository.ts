import { CreateBookingReqDto } from "../dto/request/createBooking.request.dto";
import { CancelBookingResDto } from "../dto/response/cancelBooking.response.dto";
import { CreateBookingResultDto } from "../dto/response/createBooking.response.dto";
import { GetBookingDetailsResDto } from "../dto/response/getBookingDetails.response.dto";

export interface BookingDetails {
    bookedCount: number;
    bookedMemberIds: string[];
    waitlist: {
        booking_id: string;
        member_id: string;
        position: number;
    }[];
}

export interface IBookingRepository {
    getBookingDetails(classId: string): Promise<BookingDetails>;
    createBooking(data: CreateBookingReqDto): Promise<CreateBookingResultDto>;
    cancelBooking(bookingId: string): Promise<CancelBookingResDto>;
    findBookingById(bookingId: string): Promise<GetBookingDetailsResDto | null>;
}
