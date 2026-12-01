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
}
