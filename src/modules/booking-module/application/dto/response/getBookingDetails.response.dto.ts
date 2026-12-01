export type BookingStatus = "booked" | "waitlisted" | "cancelled" | "skipped";

export interface GetBookingDetailsResDto {
    booking_id: string;
    class_id: string;
    member_id: string;
    status: BookingStatus;
    waitlist_position: number | null;
}
