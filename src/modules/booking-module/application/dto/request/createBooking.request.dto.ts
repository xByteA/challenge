export interface CreateBookingReqDto {
    classId: string;
    memberId: string;
    idempotencyKey: string;
}
