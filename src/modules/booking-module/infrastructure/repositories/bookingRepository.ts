import { createHash, randomUUID } from "node:crypto";
import { Pool, PoolClient } from "pg";
import { AppError } from "../../../../shared/errors/appError";
import {
    BookingDetails,
    IBookingRepository,
} from "../../application/interfaces/IBookingRepository";
import { CreateBookingReqDto } from "../../application/dto/request/createBooking.request.dto";
import { CancelBookingResDto } from "../../application/dto/response/cancelBooking.response.dto";
import {
    CreateBookingResDto,
    CreateBookingResultDto,
} from "../../application/dto/response/createBooking.response.dto";
import {
    BookingStatus,
    GetBookingDetailsResDto,
} from "../../application/dto/response/getBookingDetails.response.dto";

interface BookingRow {
    booking_id: string;
    member_id: string;
    status: BookingStatus;
    waitlist_position: number | null;
}

interface ClassBookingRow {
    id: string;
    capacity: number;
    booked_count: number;
}

interface IdempotencyRow {
    response_body: CreateBookingResDto;
    response_status: number;
}

interface WaitlistRow {
    booking_id: string;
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

    async createBooking(data: CreateBookingReqDto): Promise<CreateBookingResultDto> {
        const { classId, memberId, idempotencyKey } = data;
        const client = await this.pool.connect();
        let inTransaction = false;
        try {
            await client.query("BEGIN");
            inTransaction = true;

            const requestHash = createHash("sha256")
                .update(JSON.stringify({ classId, memberId }))
                .digest("hex");
            await client.query(
                `INSERT INTO idempotency_records
                    (idempotency_key, request_hash, response_body, response_status)
                VALUES ($1, $2, '{}'::jsonb, 0)
                ON CONFLICT (idempotency_key) DO NOTHING`,
                [idempotencyKey, requestHash]
            );

            const idempotencyResult = await client.query<IdempotencyRow>(
                `SELECT response_body, response_status
                FROM idempotency_records
                WHERE idempotency_key = $1
                FOR UPDATE`,
                [idempotencyKey]
            );
            const idempotencyRecord = idempotencyResult.rows[0];
            if (!idempotencyRecord) {
                throw new AppError(
                    "idempotency_record_failed",
                    "Failed to reserve the idempotency key",
                    500
                );
            }

            if (idempotencyRecord.response_status !== 0) {
                await client.query("COMMIT");
                inTransaction = false;
                return { body: idempotencyRecord.response_body, statusCode: 200 };
            }

            const classResult = await client.query<ClassBookingRow>(
                `SELECT id, capacity, booked_count
                FROM classes
                WHERE id = $1
                FOR UPDATE`,
                [classId]
            );
            const classRow = classResult.rows[0];
            if (!classRow) {
                throw new AppError(
                    "class_not_found",
                    `Class ${classId} does not exist`,
                    404
                );
            }

            const memberResult = await client.query<{ active: boolean }>(
                `SELECT membership_expires_at > clock_timestamp() AS active
                FROM members
                WHERE id = $1
                FOR SHARE`,
                [memberId]
            );
            const memberRow = memberResult.rows[0];
            if (!memberRow) {
                throw new AppError(
                    "member_not_found",
                    `Member ${memberId} does not exist`,
                    404
                );
            }
            if (!memberRow.active) {
                throw new AppError(
                    "membership_inactive",
                    `Membership for member ${memberId} is inactive`,
                    403
                );
            }

            const existingBooking = await client.query(
                `SELECT 1
                FROM bookings
                WHERE class_id = $1
                    AND member_id = $2
                    AND status IN ('booked', 'waitlisted')`,
                [classId, memberId]
            );
            if (existingBooking.rowCount) {
                throw new AppError(
                    "already_booked",
                    `Member ${memberId} already has an active booking for class ${classId}`,
                    409
                );
            }

            const bookingId = randomUUID();
            let responseBody: CreateBookingResDto;

            if (classRow.booked_count < classRow.capacity) {
                await client.query(
                    `UPDATE classes
                    SET booked_count = booked_count + 1
                    WHERE id = $1`,
                    [classId]
                );
                await client.query(
                    `INSERT INTO bookings
                        (booking_id, class_id, member_id, status, waitlist_position)
                    VALUES ($1, $2, $3, 'booked', NULL)`,
                    [bookingId, classId, memberId]
                );
                responseBody = {
                    booking_id: bookingId,
                    class_id: classId,
                    member_id: memberId,
                    status: "booked",
                };
            } else {
                const positionResult = await client.query<{ position: number }>(
                    `SELECT COALESCE(MAX(waitlist_position), 0) + 1 AS position
                    FROM bookings
                    WHERE class_id = $1 AND status = 'waitlisted'`,
                    [classId]
                );
                const position = positionResult.rows[0]?.position;
                if (position === undefined) {
                    throw new AppError(
                        "waitlist_position_failed",
                        "Failed to determine the waitlist position",
                        500
                    );
                }

                await client.query(
                    `INSERT INTO bookings
                        (booking_id, class_id, member_id, status, waitlist_position)
                    VALUES ($1, $2, $3, 'waitlisted', $4)`,
                    [bookingId, classId, memberId, position]
                );
                responseBody = {
                    booking_id: bookingId,
                    class_id: classId,
                    member_id: memberId,
                    status: "waitlisted",
                    waitlist_position: position,
                };
            }

            await client.query(
                `UPDATE idempotency_records
                SET request_hash = $1, response_body = $2, response_status = 201
                WHERE idempotency_key = $3`,
                [requestHash, JSON.stringify(responseBody), idempotencyKey]
            );
            await client.query("COMMIT");
            inTransaction = false;

            return { body: responseBody, statusCode: 201 };
        } catch (error) {
            if (inTransaction) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error("Failed to roll back booking transaction", rollbackError);
                }
            }
            throw error;
        } finally {
            client.release();
        }
    }

    async cancelBooking(bookingId: string): Promise<CancelBookingResDto> {
        const client = await this.pool.connect();
        let inTransaction = false;

        try {
            await client.query("BEGIN");
            inTransaction = true;

            const initialBooking = await client.query<{ class_id: string }>(
                `SELECT class_id FROM bookings WHERE booking_id = $1`,
                [bookingId]
            );
            const initialRow = initialBooking.rows[0];
            if (!initialRow) {
                throw new AppError(
                    "booking_not_found",
                    `Booking ${bookingId} does not exist`,
                    404
                );
            }

            await client.query(
                `SELECT id FROM classes WHERE id = $1 FOR UPDATE`,
                [initialRow.class_id]
            );
            const bookingResult = await client.query<BookingRow>(
                `SELECT booking_id, member_id, status, waitlist_position
                FROM bookings
                WHERE booking_id = $1
                FOR UPDATE`,
                [bookingId]
            );
            const booking = bookingResult.rows[0];
            if (!booking) {
                throw new AppError(
                    "booking_not_found",
                    `Booking ${bookingId} does not exist`,
                    404
                );
            }
            if (booking.status === "cancelled") {
                throw new AppError(
                    "already_cancelled",
                    `Booking ${bookingId} is already cancelled`,
                    409
                );
            }

            await client.query(
                `UPDATE bookings
                SET status = 'cancelled', waitlist_position = NULL
                WHERE booking_id = $1`,
                [bookingId]
            );

            let promotedBookingId: string | null = null;
            if (booking.status === "booked") {
                await client.query(
                    `UPDATE classes
                    SET booked_count = booked_count - 1
                    WHERE id = $1`,
                    [initialRow.class_id]
                );

                while (true) {
                    const nextBookingResult = await client.query<WaitlistRow & { member_id: string }>(
                        `SELECT booking_id, member_id
                        FROM bookings
                        WHERE class_id = $1 AND status = 'waitlisted'
                        ORDER BY waitlist_position ASC
                        LIMIT 1
                        FOR UPDATE`,
                        [initialRow.class_id]
                    );
                    const nextBooking = nextBookingResult.rows[0];
                    if (!nextBooking) {
                        break;
                    }

                    const memberResult = await client.query<{ active: boolean }>(
                        `SELECT membership_expires_at > clock_timestamp() AS active
                        FROM members
                        WHERE id = $1
                        FOR SHARE`,
                        [nextBooking.member_id]
                    );
                    const member = memberResult.rows[0];
                    if (!member) {
                        throw new AppError(
                            "member_not_found",
                            `Member ${nextBooking.member_id} does not exist`,
                            404
                        );
                    }

                    if (!member.active) {
                        await client.query(
                            `UPDATE bookings
                            SET status = 'skipped', waitlist_position = NULL
                            WHERE booking_id = $1`,
                            [nextBooking.booking_id]
                        );
                        continue;
                    }

                    await client.query(
                        `UPDATE bookings
                        SET status = 'booked', waitlist_position = NULL
                        WHERE booking_id = $1`,
                        [nextBooking.booking_id]
                    );
                    await client.query(
                        `UPDATE classes
                        SET booked_count = booked_count + 1
                        WHERE id = $1`,
                        [initialRow.class_id]
                    );
                    promotedBookingId = nextBooking.booking_id;
                    break;
                }
            }

            await this.compactWaitlist(client, initialRow.class_id);
            await client.query("COMMIT");
            inTransaction = false;

            return {
                booking_id: bookingId,
                status: "cancelled",
                promoted_booking_id: promotedBookingId,
            };
        } catch (error) {
            if (inTransaction) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error("Failed to roll back booking cancellation", rollbackError);
                }
            }
            throw error;
        } finally {
            client.release();
        }
    }

    async findBookingById(bookingId: string): Promise<GetBookingDetailsResDto | null> {
        const result = await this.pool.query<GetBookingDetailsResDto>(
            `SELECT booking_id, class_id, member_id, status, waitlist_position
            FROM bookings
            WHERE booking_id = $1`,
            [bookingId]
        );
        return result.rows[0] ?? null;
    }

    private async compactWaitlist(client: PoolClient, classId: string): Promise<void> {
        const result = await client.query<WaitlistRow & { waitlist_position: number }>(
            `SELECT booking_id, waitlist_position
            FROM bookings
            WHERE class_id = $1 AND status = 'waitlisted'
            ORDER BY waitlist_position ASC
            FOR UPDATE`,
            [classId]
        );

        for (let index = 0; index < result.rows.length; index += 1) {
            const booking = result.rows[index];
            if (!booking) {
                continue;
            }
            const position = index + 1;
            if (booking.waitlist_position !== position) {
                await client.query(
                    `UPDATE bookings
                    SET waitlist_position = $1
                    WHERE booking_id = $2`,
                    [position, booking.booking_id]
                );
            }
        }
    }
}
