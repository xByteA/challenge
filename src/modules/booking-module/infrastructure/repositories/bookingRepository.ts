import { Pool } from "pg";
import { AppError } from "../../../../shared/errors/appError";
import { BookingDetails, IBookingRepository } from "../../application/interfaces/IBookingRepository";

interface BookingRow {
    booking_id: string;
    member_id: string;
    status: "booked" | "waitlisted";
    waitlist_position: number | null;
}

export class PostgresBookingRepository implements IBookingRepository {
    constructor(private readonly pool: Pool) {}

    async getBookingDetails(classId: string): Promise<BookingDetails> {
        const result = await this.pool.query<BookingRow>(
            `SELECT booking_id, member_id, status, waitlist_position
            FROM bookings
            WHERE class_id = $1
                AND status IN ('booked', 'waitlisted')
            ORDER BY
                CASE WHEN status = 'waitlisted' THEN 1 ELSE 0 END,
                waitlist_position ASC`,
            [classId]
        );

        const bookedMemberIds: string[] = [];
        const waitlist: BookingDetails["waitlist"] = [];

        for (const row of result.rows) {
            if (row.status === "booked") {
                bookedMemberIds.push(row.member_id);
                continue;
            }

            if (row.waitlist_position === null) {
                throw new AppError(
                    "booking_query_failed",
                    "Waitlisted booking is missing its position",
                    500
                );
            }

            waitlist.push({
                booking_id: row.booking_id,
                member_id: row.member_id,
                position: row.waitlist_position,
            });
        }

        return { bookedCount: bookedMemberIds.length, bookedMemberIds, waitlist };
    }
}
