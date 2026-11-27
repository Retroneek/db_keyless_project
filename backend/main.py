import mysql.connector
from flask import Flask, jsonify

app = Flask(__name__)

def connect():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="YOUR_PASSWORD_HERE",
        database="CarRentalDB",
    )

@app.route("/vehicles")
def vehicles():
    db = connect()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM Vehicle ORDER BY DailyRate")
    cars = cursor.fetchall()
    db.close()

    for car in cars:
        car["DailyRate"] = float(car["DailyRate"])
    return jsonify(cars)

@app.route("/vehicles/<vehicle_id>")
def one_vehicle(vehicle_id):
    db = connect()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM Vehicle WHERE VehicleID = %s", (vehicle_id,))
    car = cursor.fetchone()
    db.close()

    if car is None:
        return jsonify(error="car not found"), 404
    car["DailyRate"] = float(car["DailyRate"])
    return jsonify(car)

if __name__ == "__main__":
    app.run(debug=True, port=5000)