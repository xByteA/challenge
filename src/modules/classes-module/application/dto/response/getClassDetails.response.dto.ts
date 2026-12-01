export interface GetClassDetailsResDto {
    id: string,
    name: string,
    capacity: number,
    booked_count: number,
    booked_member_ids: string[],
    waitlist: {
    booking_id: string;
    member_id: string;
    position: number;
    }[]
}