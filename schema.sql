CREATE TABLE members (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    membership_expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE classes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    capacity INTEGER NOT NULL CHECK (capacity >= 1),
    starts_at TIMESTAMPTZ NOT NULL,
    booked_count INTEGER NOT NULL DEFAULT 0
        CHECK (booked_count >= 0 AND booked_count <= capacity)
);

CREATE TABLE bookings (
    booking_id TEXT PRIMARY KEY,
    class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    status TEXT NOT NULL
        CHECK (status IN ('booked', 'waitlisted', 'cancelled', 'skipped')),
    waitlist_position INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
        (status = 'waitlisted' AND waitlist_position IS NOT NULL AND waitlist_position >= 1)
        OR (status <> 'waitlisted' AND waitlist_position IS NULL)
    )
);

CREATE UNIQUE INDEX one_booking
    ON bookings (class_id, member_id)
    WHERE status IN ('booked', 'waitlisted');

CREATE UNIQUE INDEX bookings_waitlist_order
    ON bookings (class_id, waitlist_position)
    WHERE status = 'waitlisted';

CREATE INDEX idx_bookings_member_id
    ON bookings (member_id);

CREATE TABLE idempotency_records (
    idempotency_key TEXT PRIMARY KEY,
    request_hash TEXT NOT NULL,
    response_body JSONB NOT NULL,
    response_status INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
