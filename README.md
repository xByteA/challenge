# PulseGym Booking Engine

PulseGym is a TypeScript/Express API backed by PostgreSQL. It creates class
bookings, maintains a FIFO waitlist, and promotes eligible members when booked
spots open.

## Design

The booking module separates HTTP routes and validation, request/response DTOs,
use cases, and a PostgreSQL repository. Class details use a `BookingPort` to
read booking counts and waitlist data without depending on the booking
repository directly. PostgreSQL stores members, classes, bookings, and
idempotency records.

The API supports `POST /classes/{class_id}/bookings`,
`DELETE /bookings/{booking_id}`, and `GET /bookings/{booking_id}`. Booking
requests require an `Idempotency-Key`. A full class adds eligible members to
the waitlist; cancellation skips members whose memberships have expired and
promotes the next eligible member.

## Preventing race conditions

Booking and cancellation operations run in database transactions. Before
checking capacity or changing a waitlist, each operation locks that class row
with `SELECT ... FOR UPDATE`. Requests for one class are therefore serialized:
the capacity check, booking insert, and `booked_count` update happen together,
so simultaneous requests cannot claim the same last spot. Waitlist positions
are assigned and compacted under that same lock.

Idempotency keys have a database primary key. Concurrent requests using the
same key wait on the same record and replay its stored response instead of
creating another booking. Membership rows are locked while eligibility is
checked. Cancellation, skips, promotion, and position updates commit together
or roll back together. Database constraints provide additional safeguards for
capacity and duplicate active bookings.

## Run and test

Start the API and PostgreSQL:

```sh
docker compose up --build
```

The API listens on `http://localhost:8080`. In another terminal, run:

```sh
python check.py
```

The public check script passed 19/19 checks. It is sequential and does not
exercise the challenge's concurrent-request stress tests. The project's own
tests cover concurrent last-spot bookings, concurrent idempotent retries, and
promotion after an expired waitlist entry:

```sh
python -m unittest discover -s tests -v
```

These tests use unique fixtures and do not reset existing database records.

## What I would improve with more time

I would extend the concurrency tests to hundreds of simultaneous requests,
add failure-injection and randomized stress tests, and add database migration
management and metrics for transaction and lock wait times.
