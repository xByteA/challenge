import concurrent.futures
import json
import os
import time
import unittest
import urllib.error
import urllib.request
import uuid


BASE_URL = os.environ.get("PULSEGYM_BASE_URL", "http://localhost:8080").rstrip("/")
FUTURE = "2099-12-31T23:59:59Z"
PAST = "2000-01-01T00:00:00Z"


def api_call(method, path, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json", **(headers or {})},
    )
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            raw_body = response.read()
            return response.status, json.loads(raw_body) if raw_body else None
    except urllib.error.HTTPError as error:
        raw_body = error.read()
        return error.code, json.loads(raw_body) if raw_body else None


class BookingApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        for _ in range(30):
            try:
                status, _ = api_call("GET", "/health")
                if status == 200:
                    return
            except OSError:
                pass
            time.sleep(1)
        raise RuntimeError(f"API did not become available at {BASE_URL}")

    def create_member(self, membership_expires_at=FUTURE):
        member_id = f"test-member-{uuid.uuid4().hex}"
        status, body = api_call(
            "POST",
            "/members",
            {
                "id": member_id,
                "name": "Booking API test",
                "membership_expires_at": membership_expires_at,
            },
        )
        self.assertEqual(status, 201, body)
        return member_id

    def create_class(self, capacity):
        class_id = f"test-class-{uuid.uuid4().hex}"
        status, body = api_call(
            "POST",
            "/classes",
            {
                "id": class_id,
                "name": "Booking API test",
                "capacity": capacity,
                "starts_at": FUTURE,
            },
        )
        self.assertEqual(status, 201, body)
        return class_id

    def book(self, class_id, member_id, key=None):
        return api_call(
            "POST",
            f"/classes/{class_id}/bookings",
            {"member_id": member_id},
            {"Idempotency-Key": key or str(uuid.uuid4())},
        )

    def test_concurrent_bookings_respect_capacity_and_waitlist_positions(self):
        capacity = 3
        member_ids = [self.create_member() for _ in range(20)]
        class_id = self.create_class(capacity)

        def book_member(member_id):
            return self.book(class_id, member_id)

        with concurrent.futures.ThreadPoolExecutor(max_workers=len(member_ids)) as executor:
            responses = list(executor.map(book_member, member_ids))

        self.assertTrue(all(status == 201 for status, _ in responses), responses)
        self.assertEqual(
            sum(body["status"] == "booked" for _, body in responses),
            capacity,
        )
        self.assertEqual(
            sum(body["status"] == "waitlisted" for _, body in responses),
            len(member_ids) - capacity,
        )

        status, details = api_call("GET", f"/classes/{class_id}")
        self.assertEqual(status, 200, details)
        self.assertEqual(details["booked_count"], capacity)
        self.assertEqual(len(details["booked_member_ids"]), capacity)
        positions = [entry["position"] for entry in details["waitlist"]]
        self.assertEqual(positions, list(range(1, len(member_ids) - capacity + 1)))
        expected_waitlist = [
            member_id
            for _, member_id in sorted(
                (body["waitlist_position"], body["member_id"])
                for _, body in responses
                if body["status"] == "waitlisted"
            )
        ]
        self.assertEqual(
            [entry["member_id"] for entry in details["waitlist"]],
            expected_waitlist,
        )

    def test_concurrent_idempotent_retries_create_one_booking(self):
        class_id = self.create_class(capacity=2)
        member_id = self.create_member()
        idempotency_key = f"test-key-{uuid.uuid4().hex}"

        def retry_booking(_):
            return self.book(class_id, member_id, idempotency_key)

        with concurrent.futures.ThreadPoolExecutor(max_workers=12) as executor:
            responses = list(executor.map(retry_booking, range(12)))

        statuses = [status for status, _ in responses]
        self.assertEqual(statuses.count(201), 1, responses)
        self.assertEqual(statuses.count(200), 11, responses)
        self.assertTrue(all(body == responses[0][1] for _, body in responses))

        status, details = api_call("GET", f"/classes/{class_id}")
        self.assertEqual(status, 200, details)
        self.assertEqual(details["booked_count"], 1)
        self.assertEqual(details["booked_member_ids"], [member_id])

    def test_cancellation_skips_expired_member_and_promotes_next(self):
        class_id = self.create_class(capacity=1)
        owner_id = self.create_member()
        expired_id = self.create_member()
        eligible_id = self.create_member()

        status, owner_booking = self.book(class_id, owner_id)
        self.assertEqual(status, 201, owner_booking)
        status, expired_booking = self.book(class_id, expired_id)
        self.assertEqual(status, 201, expired_booking)
        status, eligible_booking = self.book(class_id, eligible_id)
        self.assertEqual(status, 201, eligible_booking)

        status, _ = api_call(
            "PATCH",
            f"/members/{expired_id}",
            {"membership_expires_at": PAST},
        )
        self.assertEqual(status, 200)

        status, cancellation = api_call(
            "DELETE",
            f"/bookings/{owner_booking['booking_id']}",
        )
        self.assertEqual(status, 200, cancellation)
        self.assertEqual(
            cancellation["promoted_booking_id"],
            eligible_booking["booking_id"],
        )

        status, expired_details = api_call(
            "GET",
            f"/bookings/{expired_booking['booking_id']}",
        )
        self.assertEqual(status, 200, expired_details)
        self.assertEqual(expired_details["status"], "skipped")

        status, eligible_details = api_call(
            "GET",
            f"/bookings/{eligible_booking['booking_id']}",
        )
        self.assertEqual(status, 200, eligible_details)
        self.assertEqual(eligible_details["status"], "booked")

        status, class_details = api_call("GET", f"/classes/{class_id}")
        self.assertEqual(status, 200, class_details)
        self.assertEqual(class_details["booked_count"], 1)
        self.assertEqual(class_details["waitlist"], [])


if __name__ == "__main__":
    unittest.main()
