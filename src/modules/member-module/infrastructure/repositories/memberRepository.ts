
import { Pool } from "pg";
import { Member } from "../../domain/entities/member";
import { IMemberRepository } from "../../application/interfaces/IMemberRepository";
import { AppError } from "../../../../shared/errors/appError";

interface MemberRow {
    id: string;
    name: string;
    membership_expires_at: Date;
}

export class PostgresMemberRepository implements IMemberRepository {
    constructor(
        private readonly pool: Pool
    ) {}

    async findMemberById(id: string): Promise<Member | null> {
    const result = await this.pool.query<MemberRow>(
        `SELECT id, name, membership_expires_at
        FROM members
        WHERE id = $1`,
        [id]
    );

    const row = result.rows[0];

    if (!row) {
        return null;
    }

    return new Member(
        row.id,
        row.name,
        new Date(row.membership_expires_at)
    );
}

    async createMember(member: Member): Promise<Member> {
        try {
            const result = await this.pool.query<MemberRow>(
                `INSERT INTO members (id, name, membership_expires_at)
                VALUES ($1, $2, $3)
                RETURNING id, name, membership_expires_at`,
                [
                    member.id,
                    member.name,
                    member.membershipExpiresAt
                ]
            );

            const row = result.rows[0];
            if (!row) {
                throw new AppError("member_creation_failed", "Failed to create member", 500);
            }
            return new Member(
                row.id,
                row.name,
                new Date(row.membership_expires_at)
            );
        } catch (error: any) {
            if (error.code === "23505") {
                throw new AppError(
                    "member_exists",
                    "Member already exists",
                    409
                );
            }

            throw error;
        }
    }

    async updateMember(member: Member): Promise<Member> {
        const result = await this.pool.query<MemberRow>(
            `UPDATE members
            SET membership_expires_at = $1
            WHERE id = $2
            RETURNING id, name, membership_expires_at`,
            [
                member.membershipExpiresAt,
                member.id
            ]
        );
        
        if (result.rows.length === 0 || !result.rows[0]) {
            throw new AppError("member_not_found", "Member not found", 404);
        }

        const row = result.rows[0];


        return new Member(
            row.id,
            row.name,
            new Date(row.membership_expires_at)
        );
    }
}
