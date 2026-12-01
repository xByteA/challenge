import { AppError } from "../../../../shared/errors/appError";
import { GetClassDetailsReqDto } from "../dto/request/getClassDetails.request.dto";
import { GetClassDetailsResDto } from "../dto/response/getClassDetails.response.dto";
import { IClassRepository } from "../interfaces/IClassRepository";
import { BookingPort } from "../ports/bookingPort";

export class GetClassDetailsUseCase {
    constructor(
        private readonly classRepo: IClassRepository,
        private readonly bookingQuery: BookingPort,
    ) {}

    async execute(classId: GetClassDetailsReqDto): Promise<GetClassDetailsResDto> {
        const classExist= await this.classRepo.findClassById(classId.classId);

        if (!classExist) {
            throw new AppError("class_not_found","Class not found",404);
        }

        const bookingDetails= await this.bookingQuery.getBookingDetails(classId.classId);

        return {
            id: classExist.id,
            name: classExist.name,
            capacity: classExist.capacity,
            booked_count: bookingDetails.bookedCount,
            booked_member_ids: bookingDetails.bookedMemberIds,
            waitlist: bookingDetails.waitlist.map(({ booking_id, member_id, position }) => ({
                booking_id,
                member_id,
                position,
            })),
        };
    }
}