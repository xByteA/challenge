
import { Pool } from "pg";
import { AppError } from "../../../../shared/errors/appError";
import { IClassRepository } from "../../application/interfaces/IClassRepository";
import { Class } from "../../domain/entities/class";

interface ClassRow {
    id: string;
    name: string;
    capacity: number;
    starts_at: Date;
}

export class PostgresClassRepository implements IClassRepository {
    constructor(private readonly pool: Pool) {}

    async findClassById(id: string): Promise<Class | null> {
        const result = await this.pool.query<ClassRow>(
            `SELECT id, name, capacity, starts_at
            FROM classes
            WHERE id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return null;
        }

        const row = result.rows[0];
        if (!row) {
            throw new AppError(
                "class_creation_failed",
                "Failed to create class",
                500
            );
        }

        return this.toDomain(row);
    }

    async createClass(classEntity: Class): Promise<Class> {
        try {
            const result = await this.pool.query<ClassRow>(
                `INSERT INTO classes (id, name, capacity, starts_at)
                VALUES ($1, $2, $3, $4)
                RETURNING id, name, capacity, starts_at`,
                [
                    classEntity.id,
                    classEntity.name,
                    classEntity.capacity,
                    classEntity.startsAt
                ]
            );

        const row = result.rows[0];
        if (!row) {
            throw new AppError(
                "class_creation_failed",
                "Failed to create class",
                500
            );
        }

        return this.toDomain(row);

        } catch (error: unknown) {
            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === "23505"
            ) {
                throw new AppError(
                    "class_exists",
                    "Class already exists",
                    409
                );
            }

            throw error;
        }
    }

    private toDomain(row: ClassRow): Class {
        return new Class(
            row.id,
            row.name,
            row.capacity,
            new Date(row.starts_at)
        );
    }
}
