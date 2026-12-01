export interface CancelBookingResDto {
    booking_id: string;
    status: "cancelled";
    promoted_booking_id: string | null;
}
