export interface BookingPort {
    getBookingDetails(classId: string): Promise<{
        bookedCount: number;
        bookedMemberIds: string[];
        waitlist: {
            booking_id: string;
            member_id: string;
            position: number;
        }[];
    }>;
}
