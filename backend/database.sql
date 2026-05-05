-- Railway Reservation System Database Schema

-- Create database
CREATE DATABASE IF NOT EXISTS railway_reservation;
USE railway_reservation;

-- Stations table
CREATE TABLE IF NOT EXISTS stations (
    station_id INT PRIMARY KEY AUTO_INCREMENT,
    station_name VARCHAR(100) NOT NULL,
    station_code VARCHAR(10) UNIQUE NOT NULL,
    city VARCHAR(50) NOT NULL,
    state VARCHAR(50) NOT NULL
);

-- Trains table
CREATE TABLE IF NOT EXISTS trains (
    train_id INT PRIMARY KEY AUTO_INCREMENT,
    train_number VARCHAR(20) UNIQUE NOT NULL,
    train_name VARCHAR(100) NOT NULL,
    source_station_id INT NOT NULL,
    destination_station_id INT NOT NULL,
    departure_time TIME NOT NULL,
    arrival_time TIME NOT NULL,
    total_seats INT NOT NULL DEFAULT 50,
    available_seats INT NOT NULL DEFAULT 50,
    fare DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (source_station_id) REFERENCES stations(station_id),
    FOREIGN KEY (destination_station_id) REFERENCES stations(station_id)
);

-- Passengers table
CREATE TABLE IF NOT EXISTS passengers (
    passenger_id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    age INT NOT NULL,
    gender VARCHAR(10) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20) NOT NULL
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
    booking_id INT PRIMARY KEY AUTO_INCREMENT,
    train_id INT NOT NULL,
    passenger_id INT NOT NULL,
    booking_date DATE NOT NULL,
    travel_date DATE NOT NULL,
    seat_number INT,
    booking_status VARCHAR(20) DEFAULT 'confirmed',
    total_fare DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (train_id) REFERENCES trains(train_id),
    FOREIGN KEY (passenger_id) REFERENCES passengers(passenger_id)
);

-- Insert sample stations
INSERT INTO stations (station_name, station_code, city, state) VALUES
('Mumbai Central', 'MMCT', 'Mumbai', 'Maharashtra'),
('New Delhi', 'NDLS', 'Delhi', 'Delhi'),
('Bangalore City', 'SBC', 'Bangalore', 'Karnataka'),
('Chennai Central', 'MAS', 'Chennai', 'Tamil Nadu'),
('Kolkata Howrah', 'HWH', 'Kolkata', 'West Bengal'),
('Pune Junction', 'PUNE', 'Pune', 'Maharashtra'),
('Hyderabad Deccan', 'HYB', 'Hyderabad', 'Telangana'),
('Ahmedabad Junction', 'ADI', 'Ahmedabad', 'Gujarat');

-- Insert sample trains
INSERT INTO trains (train_number, train_name, source_station_id, destination_station_id, departure_time, arrival_time, total_seats, available_seats, fare) VALUES
('12301', 'Rajdhani Express', 1, 2, '16:00:00', '08:30:00', 50, 50, 2500.00),
('12302', 'Rajdhani Express', 2, 1, '16:00:00', '08:30:00', 50, 50, 2500.00),
('12627', 'Karnataka Express', 2, 3, '20:00:00', '10:00:00', 50, 50, 1800.00),
('12628', 'Karnataka Express', 3, 2, '20:00:00', '10:00:00', 50, 50, 1800.00),
('12621', 'Tamil Nadu Express', 2, 4, '22:00:00', '12:00:00', 50, 50, 2000.00),
('12622', 'Tamil Nadu Express', 4, 2, '22:00:00', '12:00:00', 50, 50, 2000.00),
('12801', 'Howrah Mail', 2, 5, '20:30:00', '10:00:00', 50, 50, 2200.00),
('12802', 'Howrah Mail', 5, 2, '20:30:00', '10:00:00', 50, 50, 2200.00);

