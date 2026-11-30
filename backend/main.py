import os
import uuid
from datetime import date

import mysql.connector
from flask import Flask, jsonify, request

app = Flask(__name__)

# Availability is derived from bookings rather than read from the stored
# CurrentAvailability column, so it can never drift out of sync:
#   - 'Maintenance' is set by staff in the Vehicle table and always wins;
#   - 'Rented' means an Active booking covers today's date;
#   - otherwise the car is 'Available'.
# The query needs the Vehicle table aliased as `v` and one parameter: today's date.
VEHICLE_SELECT = """
    SELECT v.VehicleID       AS id,
           v.Make            AS make,
           v.Model           AS model,
           v.Year            AS year,
           v.LicensePlate    AS licensePlate,
           v.ConditionStatus AS conditionStatus,
           CASE
               WHEN v.CurrentAvailability = 'Maintenance' THEN 'Maintenance'
               WHEN EXISTS (
                   SELECT 1 FROM Booking b
                   WHERE b.VehicleID = v.VehicleID
                     AND b.BookingStatus = 'Active'
                     AND %(today)s BETWEEN b.StartDate AND b.EndDate
               ) THEN 'Rented'
               ELSE 'Available'
           END               AS availability,
           v.DailyRate       AS pricePerDay
    FROM Vehicle v
"""

CUSTOMER_COLUMNS = """
    CustomerID           AS id,
    FirstName            AS firstName,
    LastName             AS lastName,
    PhoneNumber          AS phoneNumber,
    DriversLicenseNumber AS driversLicenseNumber
"""

BOOKING_QUERY = """
    SELECT b.BookingNumber AS bookingNumber,
           b.StartDate     AS startDate,
           b.EndDate       AS endDate,
           b.BookingStatus AS status,
           p.PaymentNumber AS paymentNumber,
           p.AmountDue     AS totalPrice,
           p.PaymentStatus AS paymentStatus,
           v.VehicleID     AS vehicleId,
           v.Make          AS make,
           v.Model         AS model,
           v.Year          AS year,
           v.LicensePlate  AS licensePlate,
           v.DailyRate     AS pricePerDay
    FROM Booking b
    JOIN Vehicle v ON v.VehicleID = b.VehicleID
    LEFT JOIN Payment p ON p.BookingNumber = b.BookingNumber
"""


def connect():
    return mysql.connector.connect(
        host=os.environ.get("DB_HOST", "localhost"),
        user=os.environ.get("DB_USER", "root"),
        password=os.environ.get("DB_PASSWORD", ""),
        database=os.environ.get("DB_NAME", "CarRentalDB"),
    )


def clean_vehicle(car):
    car["pricePerDay"] = float(car["pricePerDay"])
    return car


def booking_json(row):
    """Shape a BOOKING_QUERY row the way the My Bookings page expects it."""
    return {
        "bookingNumber": row["bookingNumber"],
        "startDate": row["startDate"].isoformat(),
        "endDate": row["endDate"].isoformat(),
        "status": row["status"],
        "totalPrice": float(row["totalPrice"]) if row["totalPrice"] is not None else None,
        "paymentNumber": row["paymentNumber"],
        "paymentStatus": row["paymentStatus"],
        "vehicle": {
            "id": row["vehicleId"],
            "make": row["make"],
            "model": row["model"],
            "year": row["year"],
            "licensePlate": row["licensePlate"],
            "pricePerDay": float(row["pricePerDay"]),
        },
    }


def rental_days(start, end):
    # Same rule as ReservePage: a same-day rental still counts as one day.
    return max(1, (end - start).days)


# ---------- Vehicles ----------

@app.route("/api/vehicles")
def vehicles():
    db = connect()
    cursor = db.cursor(dictionary=True)
    cursor.execute(VEHICLE_SELECT + " ORDER BY v.DailyRate", {"today": date.today()})
    cars = cursor.fetchall()
    db.close()
    return jsonify([clean_vehicle(car) for car in cars])


@app.route("/api/vehicles/<vehicle_id>")
def one_vehicle(vehicle_id):
    """One car, plus `bookedDates`: its current and upcoming Active bookings,
    so the Reserve page can show which dates are already taken."""
    today = date.today()
    db = connect()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        VEHICLE_SELECT + " WHERE v.VehicleID = %(id)s",
        {"today": today, "id": vehicle_id},
    )
    car = cursor.fetchone()
    if car is None:
        db.close()
        return jsonify(error="car not found"), 404

    cursor.execute(
        """SELECT StartDate, EndDate FROM Booking
           WHERE VehicleID = %s AND BookingStatus = 'Active' AND EndDate >= %s
           ORDER BY StartDate""",
        (vehicle_id, today),
    )
    car["bookedDates"] = [
        {"startDate": row["StartDate"].isoformat(), "endDate": row["EndDate"].isoformat()}
        for row in cursor.fetchall()
    ]
    db.close()
    return jsonify(clean_vehicle(car))


# ---------- Customers ----------

@app.route("/api/customers/<customer_id>")
def one_customer(customer_id):
    db = connect()
    cursor = db.cursor(dictionary=True)
    cursor.execute(f"SELECT {CUSTOMER_COLUMNS} FROM Customer WHERE CustomerID = %s", (customer_id,))
    customer = cursor.fetchone()
    db.close()

    if customer is None:
        return jsonify(error="customer not found"), 404
    return jsonify(customer)


@app.route("/api/customers/<customer_id>/bookings")
def customer_bookings(customer_id):
    db = connect()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT 1 FROM Customer WHERE CustomerID = %s", (customer_id,))
    if cursor.fetchone() is None:
        db.close()
        return jsonify(error="customer not found"), 404

    cursor.execute(
        BOOKING_QUERY + " WHERE b.CustomerID = %s ORDER BY b.StartDate DESC, b.BookingNumber DESC",
        (customer_id,),
    )
    rows = cursor.fetchall()
    db.close()
    return jsonify([booking_json(row) for row in rows])


# ---------- Bookings ----------

@app.route("/api/bookings", methods=["POST"])
def create_booking():
    """
    Body: {"customerId": "CUST-001", "vehicleId": "VEH-001",
           "startDate": "2026-12-01", "endDate": "2026-12-04"}
    Saves the Booking and its Payment row in one transaction. The total is
    computed here from DailyRate; any price the client sends is ignored.
    """
    data = request.get_json(silent=True) or {}
    customer_id = data.get("customerId")
    vehicle_id = data.get("vehicleId")

    if not customer_id or not vehicle_id:
        return jsonify(error="customerId and vehicleId are required"), 400
    try:
        start = date.fromisoformat(data.get("startDate", ""))
        end = date.fromisoformat(data.get("endDate", ""))
    except (TypeError, ValueError):
        return jsonify(error="startDate and endDate must be YYYY-MM-DD"), 400
    if end < start:
        return jsonify(error="Return date must be on or after the pick-up date"), 400

    db = connect()
    try:
        db.start_transaction()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT 1 FROM Customer WHERE CustomerID = %s", (customer_id,))
        if cursor.fetchone() is None:
            db.rollback()
            return jsonify(error="customer not found"), 404

        # Lock the vehicle row so two requests can't book the same car at once.
        cursor.execute(
            "SELECT DailyRate, CurrentAvailability FROM Vehicle WHERE VehicleID = %s FOR UPDATE",
            (vehicle_id,),
        )
        vehicle = cursor.fetchone()
        if vehicle is None:
            db.rollback()
            return jsonify(error="car not found"), 404
        if vehicle["CurrentAvailability"] == "Maintenance":
            db.rollback()
            return jsonify(error="This car is in maintenance and can't be booked"), 409

        # Any active booking whose dates touch the requested range is a conflict.
        cursor.execute(
            """SELECT BookingNumber, StartDate, EndDate FROM Booking
               WHERE VehicleID = %s AND BookingStatus = 'Active'
                 AND StartDate <= %s AND EndDate >= %s
               LIMIT 1""",
            (vehicle_id, end, start),
        )
        clash = cursor.fetchone()
        if clash is not None:
            db.rollback()
            return jsonify(
                error=f"This car is already booked from {clash['StartDate']} to {clash['EndDate']}"
            ), 409

        total = rental_days(start, end) * vehicle["DailyRate"]  # Decimal math
        booking_number = "BKG-" + uuid.uuid4().hex[:10].upper()
        payment_number = "PAY-" + uuid.uuid4().hex[:10].upper()

        cursor.execute(
            """INSERT INTO Booking (BookingNumber, CustomerID, VehicleID, StartDate, EndDate, BookingStatus)
               VALUES (%s, %s, %s, %s, %s, 'Active')""",
            (booking_number, customer_id, vehicle_id, start, end),
        )
        cursor.execute(
            """INSERT INTO Payment (PaymentNumber, BookingNumber, AmountDue, PaymentStatus, PaymentDate)
               VALUES (%s, %s, %s, 'Pending', NULL)""",
            (payment_number, booking_number, total),
        )
        db.commit()

        cursor.execute(BOOKING_QUERY + " WHERE b.BookingNumber = %s", (booking_number,))
        return jsonify(booking_json(cursor.fetchone())), 201
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
