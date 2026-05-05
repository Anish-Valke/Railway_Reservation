-- View all data in railway_reservation database
USE railway_reservation;

-- View all stations
SELECT '=== STATIONS ===' as info;
SELECT * FROM stations;

-- View all trains
SELECT '=== TRAINS ===' as info;
SELECT 
    t.train_id,
    t.train_number,
    t.train_name,
    s1.station_name as source,
    s2.station_name as destination,
    t.departure_time,
    t.arrival_time,
    t.available_seats,
    t.fare
FROM trains t
JOIN stations s1 ON t.source_station_id = s1.station_id
JOIN stations s2 ON t.destination_station_id = s2.station_id;

-- View all passengers
SELECT '=== PASSENGERS ===' as info;
SELECT * FROM passengers;

-- View all bookings
SELECT '=== BOOKINGS ===' as info;
SELECT 
    b.booking_id,
    b.booking_date,
    b.travel_date,
    b.seat_number,
    b.booking_status,
    b.total_fare,
    t.train_number,
    t.train_name,
    p.first_name,
    p.last_name,
    p.phone,
    s1.station_name as from_station,
    s2.station_name as to_station
FROM bookings b
JOIN trains t ON b.train_id = t.train_id
JOIN passengers p ON b.passenger_id = p.passenger_id
JOIN stations s1 ON t.source_station_id = s1.station_id
JOIN stations s2 ON t.destination_station_id = s2.station_id
ORDER BY b.booking_id DESC;


