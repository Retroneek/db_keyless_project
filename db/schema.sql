DROP DATABASE IF EXISTS CarRentalDB;
CREATE DATABASE CarRentalDB;
USE CarRentalDB;

CREATE TABLE Customer (
    CustomerID VARCHAR(50) PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    PhoneNumber VARCHAR(20) NOT NULL,
    DriversLicenseNumber VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE Vehicle (
    VehicleID VARCHAR(50) PRIMARY KEY,
    Make VARCHAR(50) NOT NULL,
    Model VARCHAR(50) NOT NULL,
    Year INT NOT NULL,
    LicensePlate VARCHAR(20) UNIQUE NOT NULL,
    ConditionStatus VARCHAR(50) NOT NULL CHECK (ConditionStatus IN ('Excellent', 'Good', 'Fair', 'Needs Maintenance')),
    CurrentAvailability VARCHAR(50) NOT NULL CHECK (CurrentAvailability IN ('Available', 'Rented', 'Maintenance')),
    DailyRate DECIMAL(6,2) NOT NULL CHECK (DailyRate > 0)
);

CREATE TABLE Booking (
    BookingNumber VARCHAR(50) PRIMARY KEY,
    CustomerID VARCHAR(50) NOT NULL,
    VehicleID VARCHAR(50) NOT NULL,
    StartDate DATE NOT NULL,
    EndDate DATE NOT NULL,
    BookingStatus VARCHAR(50) NOT NULL CHECK (BookingStatus IN ('Active', 'Completed', 'Cancelled')),
    FOREIGN KEY (CustomerID) REFERENCES Customer(CustomerID),
    FOREIGN KEY (VehicleID) REFERENCES Vehicle(VehicleID),
    CHECK (EndDate >= StartDate),
    -- Serves the "is this car booked on these dates?" lookups (availability and clash checks).
    INDEX idx_booking_vehicle_dates (VehicleID, BookingStatus, StartDate, EndDate)
);

CREATE TABLE Payment (
    PaymentNumber VARCHAR(50) PRIMARY KEY,
    BookingNumber VARCHAR(50) NOT NULL,
    AmountDue DECIMAL(10,2) NOT NULL CHECK (AmountDue >= 0.00),
    PaymentStatus VARCHAR(50) NOT NULL CHECK (PaymentStatus IN ('Paid', 'Pending', 'Overdue')),
    PaymentDate DATE,
    FOREIGN KEY (BookingNumber) REFERENCES Booking(BookingNumber)
);