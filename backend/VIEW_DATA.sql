-- ============================================
-- VIEW DATA IN railway_reservation DATABASE
-- ============================================
-- IMPORTANT: Make sure you're viewing the 'railway_reservation' schema, NOT 'railway'
-- ============================================

USE railway_reservation;

-- View all bookings (most recent first)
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
    p.age,
    p.gender,
    p.phone,
    p.email,
    s1.station_name as from_station,
    s2.station_name as to_station
FROM bookings b
JOIN trains t ON b.train_id = t.train_id
JOIN passengers p ON b.passenger_id = p.passenger_id
JOIN stations s1 ON t.source_station_id = s1.station_id
JOIN stations s2 ON t.destination_station_id = s2.station_id
ORDER BY b.booking_id DESC;

-- View all passengers
SELECT * FROM passengers ORDER BY passenger_id DESC;

-- View all trains with availability
SELECT 
    train_id,
    train_number,
    train_name,
    available_seats,
    total_seats,
    fare
FROM trains
ORDER BY train_id;

-- Count records
SELECT 
    (SELECT COUNT(*) FROM bookings) as total_bookings,
    (SELECT COUNT(*) FROM passengers) as total_passengers,
    (SELECT COUNT(*) FROM trains) as total_trains,
    (SELECT COUNT(*) FROM stations) as total_stations;


