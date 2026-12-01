export interface CreateBookingResDto {
    booking_id: string;
    class_id: string;
    member_id: string;
    status: "booked" | "waitlisted";
    waitlist_position?: number;
}

export interface CreateBookingResultDto {
    body: CreateBookingResDto;
    statusCode: 200 | 201;
}
