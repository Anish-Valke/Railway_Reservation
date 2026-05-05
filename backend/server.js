const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// API Routes (must be before static files)

// Get all stations
app.get('/api/stations', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM stations ORDER BY station_name');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching stations:', error);
        res.status(500).json({ error: 'Failed to fetch stations' });
    }
});

// Get all trains
app.get('/api/trains', async (req, res) => {
    try {
        const query = `
            SELECT 
                t.*,
                s1.station_name as source_station_name,
                s1.station_code as source_station_code,
                s2.station_name as destination_station_name,
                s2.station_code as destination_station_code
            FROM trains t
            JOIN stations s1 ON t.source_station_id = s1.station_id
            JOIN stations s2 ON t.destination_station_id = s2.station_id
            ORDER BY t.train_number
        `;
        const [rows] = await db.query(query);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching trains:', error);
        res.status(500).json({ error: 'Failed to fetch trains' });
    }
});

// Search trains by source and destination
app.get('/api/trains/search', async (req, res) => {
    try {
        const { source, destination, date } = req.query;
        
        if (!source || !destination) {
            return res.status(400).json({ error: 'Source and destination are required' });
        }

        const query = `
            SELECT 
                t.*,
                s1.station_name as source_station_name,
                s1.station_code as source_station_code,
                s2.station_name as destination_station_name,
                s2.station_code as destination_station_code
            FROM trains t
            JOIN stations s1 ON t.source_station_id = s1.station_id
            JOIN stations s2 ON t.destination_station_id = s2.station_id
            WHERE s1.station_id = ? AND s2.station_id = ? AND t.available_seats > 0
            ORDER BY t.departure_time
        `;
        
        const [rows] = await db.query(query, [source, destination]);
        res.json(rows);
    } catch (error) {
        console.error('Error searching trains:', error);
        res.status(500).json({ error: 'Failed to search trains' });
    }
});

// Get train by ID
app.get('/api/trains/:id', async (req, res) => {
    try {
        const trainId = req.params.id;
        const query = `
            SELECT 
                t.*,
                s1.station_name as source_station_name,
                s1.station_code as source_station_code,
                s2.station_name as destination_station_name,
                s2.station_code as destination_station_code
            FROM trains t
            JOIN stations s1 ON t.source_station_id = s1.station_id
            JOIN stations s2 ON t.destination_station_id = s2.station_id
            WHERE t.train_id = ?
        `;
        const [rows] = await db.query(query, [trainId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Train not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching train:', error);
        res.status(500).json({ error: 'Failed to fetch train' });
    }
});

// Create booking
app.post('/api/bookings', async (req, res) => {
    try {
        const { train_id, passenger, travel_date } = req.body;
        
        if (!train_id || !passenger || !travel_date) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Validate passenger data
        if (!passenger.first_name || !passenger.last_name || !passenger.age || !passenger.gender || !passenger.phone) {
            return res.status(400).json({ error: 'Missing required passenger information' });
        }

        // Validate age
        if (passenger.age < 1 || passenger.age > 120) {
            return res.status(400).json({ error: 'Invalid age' });
        }

        // Validate train_id is a number
        if (isNaN(train_id)) {
            return res.status(400).json({ error: 'Invalid train ID' });
        }

        // Start transaction
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Check train availability
            const [trainRows] = await connection.query(
                'SELECT * FROM trains WHERE train_id = ? AND available_seats > 0',
                [train_id]
            );

            if (trainRows.length === 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'Train not available or no seats left' });
            }

            const train = trainRows[0];

            // Insert passenger
            const [passengerResult] = await connection.query(
                'INSERT INTO passengers (first_name, last_name, age, gender, email, phone) VALUES (?, ?, ?, ?, ?, ?)',
                [passenger.first_name, passenger.last_name, passenger.age, passenger.gender, passenger.email, passenger.phone]
            );

            const passenger_id = passengerResult.insertId;

            // Generate seat number
            const seat_number = train.total_seats - train.available_seats + 1;

            // Create booking
            const [bookingResult] = await connection.query(
                'INSERT INTO bookings (train_id, passenger_id, booking_date, travel_date, seat_number, total_fare, booking_status) VALUES (?, ?, CURDATE(), ?, ?, ?, ?)',
                [train_id, passenger_id, travel_date, seat_number, train.fare, 'confirmed']
            );

            // Update available seats
            await connection.query(
                'UPDATE trains SET available_seats = available_seats - 1 WHERE train_id = ?',
                [train_id]
            );

            await connection.commit();

            // Log successful booking for debugging
            console.log(`✅ Booking created: ID=${bookingResult.insertId}, Train=${train_id}, Passenger=${passenger_id}, Seat=${seat_number}`);

            res.json({
                booking_id: bookingResult.insertId,
                message: 'Booking confirmed successfully',
                seat_number: seat_number,
                total_fare: train.fare
            });
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error creating booking:', error);
        res.status(500).json({ error: 'Failed to create booking' });
    }
});

// Get all bookings
app.get('/api/bookings', async (req, res) => {
    try {
        const query = `
            SELECT 
                b.*,
                t.train_number,
                t.train_name,
                p.first_name,
                p.last_name,
                p.email,
                p.phone,
                s1.station_name as source_station_name,
                s2.station_name as destination_station_name
            FROM bookings b
            JOIN trains t ON b.train_id = t.train_id
            JOIN passengers p ON b.passenger_id = p.passenger_id
            JOIN stations s1 ON t.source_station_id = s1.station_id
            JOIN stations s2 ON t.destination_station_id = s2.station_id
            ORDER BY b.booking_date DESC, b.booking_id DESC
        `;
        const [rows] = await db.query(query);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching bookings:', error);
        res.status(500).json({ error: 'Failed to fetch bookings' });
    }
});

// Get booking by ID
app.get('/api/bookings/:id', async (req, res) => {
    try {
        const bookingId = req.params.id;
        const query = `
            SELECT 
                b.*,
                t.train_number,
                t.train_name,
                p.first_name,
                p.last_name,
                p.email,
                p.phone,
                p.age,
                p.gender,
                s1.station_name as source_station_name,
                s2.station_name as destination_station_name
            FROM bookings b
            JOIN trains t ON b.train_id = t.train_id
            JOIN passengers p ON b.passenger_id = p.passenger_id
            JOIN stations s1 ON t.source_station_id = s1.station_id
            JOIN stations s2 ON t.destination_station_id = s2.station_id
            WHERE b.booking_id = ?
        `;
        const [rows] = await db.query(query, [bookingId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Booking not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching booking:', error);
        res.status(500).json({ error: 'Failed to fetch booking' });
    }
});

// Cancel booking
app.put('/api/bookings/:id/cancel', async (req, res) => {
    try {
        const bookingId = req.params.id;
        
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Get booking details
            const [bookingRows] = await connection.query(
                'SELECT * FROM bookings WHERE booking_id = ? AND booking_status = "confirmed"',
                [bookingId]
            );

            if (bookingRows.length === 0) {
                await connection.rollback();
                return res.status(400).json({ error: 'Booking not found or already cancelled' });
            }

            const booking = bookingRows[0];

            // Update booking status
            await connection.query(
                'UPDATE bookings SET booking_status = "cancelled" WHERE booking_id = ?',
                [bookingId]
            );

            // Update available seats
            await connection.query(
                'UPDATE trains SET available_seats = available_seats + 1 WHERE train_id = ?',
                [booking.train_id]
            );

            await connection.commit();
            res.json({ message: 'Booking cancelled successfully' });
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error cancelling booking:', error);
        res.status(500).json({ error: 'Failed to cancel booking' });
    }
});

// Update booking
app.put('/api/bookings/:id', async (req, res) => {
    try {
        const bookingId = req.params.id;
        const { travel_date, seat_number } = req.body;
        
        console.log(`Update booking request: ID=${bookingId}, travel_date=${travel_date}, seat_number=${seat_number}`);
        
        if (!travel_date) {
            return res.status(400).json({ error: 'Travel date is required' });
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Check if booking exists
            const [bookingRows] = await connection.query(
                'SELECT * FROM bookings WHERE booking_id = ?',
                [bookingId]
            );

            if (bookingRows.length === 0) {
                await connection.rollback();
                connection.release();
                return res.status(404).json({ error: 'Booking not found' });
            }

            const booking = bookingRows[0];
            console.log(`Found booking: ${JSON.stringify(booking)}`);

            // Build update query
            const updateFields = [];
            const updateValues = [];

            if (travel_date) {
                updateFields.push('travel_date = ?');
                updateValues.push(travel_date);
            }

            if (seat_number) {
                updateFields.push('seat_number = ?');
                updateValues.push(parseInt(seat_number));
            }

            if (updateFields.length === 0) {
                await connection.rollback();
                connection.release();
                return res.status(400).json({ error: 'No fields to update' });
            }

            updateValues.push(bookingId);

            const updateQuery = `UPDATE bookings SET ${updateFields.join(', ')} WHERE booking_id = ?`;
            console.log(`Executing query: ${updateQuery} with values:`, updateValues);

            const [result] = await connection.query(updateQuery, updateValues);
            console.log(`Update result: ${result.affectedRows} rows affected`);

            if (result.affectedRows === 0) {
                await connection.rollback();
                connection.release();
                return res.status(400).json({ error: 'No rows were updated' });
            }

            await connection.commit();
            console.log(`✅ Booking ${bookingId} updated successfully`);
            res.json({ message: 'Booking updated successfully' });
        } catch (error) {
            await connection.rollback();
            console.error('Transaction error:', error);
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error updating booking:', error);
        res.status(500).json({ error: 'Failed to update booking', details: error.message });
    }
});

// Delete booking
app.delete('/api/bookings/:id', async (req, res) => {
    try {
        const bookingId = req.params.id;
        console.log(`Delete booking request: ID=${bookingId}`);
        
        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Get booking details
            const [bookingRows] = await connection.query(
                'SELECT * FROM bookings WHERE booking_id = ?',
                [bookingId]
            );

            if (bookingRows.length === 0) {
                await connection.rollback();
                connection.release();
                return res.status(404).json({ error: 'Booking not found' });
            }

            const booking = bookingRows[0];
            console.log(`Found booking to delete: ${JSON.stringify(booking)}`);

            // If booking is confirmed, restore seat
            if (booking.booking_status === 'confirmed') {
                await connection.query(
                    'UPDATE trains SET available_seats = available_seats + 1 WHERE train_id = ?',
                    [booking.train_id]
                );
                console.log(`Restored seat for train ${booking.train_id}`);
            }

            // Delete booking
            const [result] = await connection.query(
                'DELETE FROM bookings WHERE booking_id = ?',
                [bookingId]
            );

            console.log(`Delete result: ${result.affectedRows} rows affected`);

            if (result.affectedRows === 0) {
                await connection.rollback();
                connection.release();
                return res.status(400).json({ error: 'No rows were deleted' });
            }

            await connection.commit();
            console.log(`✅ Booking ${bookingId} deleted successfully`);
            res.json({ message: 'Booking deleted successfully' });
        } catch (error) {
            await connection.rollback();
            console.error('Transaction error:', error);
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error deleting booking:', error);
        res.status(500).json({ error: 'Failed to delete booking', details: error.message });
    }
});

// Update passenger
app.put('/api/passengers/:id', async (req, res) => {
    try {
        const passengerId = req.params.id;
        const { first_name, last_name, age, gender, email, phone } = req.body;
        
        if (!first_name || !last_name || !age || !gender || !phone) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (age < 1 || age > 120) {
            return res.status(400).json({ error: 'Invalid age' });
        }

        const [result] = await db.query(
            'UPDATE passengers SET first_name = ?, last_name = ?, age = ?, gender = ?, email = ?, phone = ? WHERE passenger_id = ?',
            [first_name, last_name, age, gender, email || null, phone, passengerId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Passenger not found' });
        }

        res.json({ message: 'Passenger updated successfully' });
    } catch (error) {
        console.error('Error updating passenger:', error);
        res.status(500).json({ error: 'Failed to update passenger' });
    }
});

// Delete passenger
app.delete('/api/passengers/:id', async (req, res) => {
    try {
        const passengerId = req.params.id;
        
        // Check if passenger has bookings
        const [bookings] = await db.query(
            'SELECT COUNT(*) as count FROM bookings WHERE passenger_id = ?',
            [passengerId]
        );

        if (bookings[0].count > 0) {
            return res.status(400).json({ error: 'Cannot delete passenger with existing bookings. Delete bookings first.' });
        }

        const [result] = await db.query(
            'DELETE FROM passengers WHERE passenger_id = ?',
            [passengerId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Passenger not found' });
        }

        res.json({ message: 'Passenger deleted successfully' });
    } catch (error) {
        console.error('Error deleting passenger:', error);
        res.status(500).json({ error: 'Failed to delete passenger' });
    }
});

// Update train
app.put('/api/trains/:id', async (req, res) => {
    try {
        const trainId = req.params.id;
        const { train_number, train_name, source_station_id, destination_station_id, departure_time, arrival_time, total_seats, fare } = req.body;
        
        if (!train_number || !train_name || !source_station_id || !destination_station_id || !departure_time || !arrival_time || !fare) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            // Get current train data
            const [trainRows] = await connection.query(
                'SELECT * FROM trains WHERE train_id = ?',
                [trainId]
            );

            if (trainRows.length === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Train not found' });
            }

            const currentTrain = trainRows[0];

            // Calculate new available seats if total_seats changed
            let available_seats = currentTrain.available_seats;
            if (total_seats && total_seats !== currentTrain.total_seats) {
                const bookedSeats = currentTrain.total_seats - currentTrain.available_seats;
                available_seats = Math.max(0, total_seats - bookedSeats);
            }

            // Update train
            await connection.query(
                'UPDATE trains SET train_number = ?, train_name = ?, source_station_id = ?, destination_station_id = ?, departure_time = ?, arrival_time = ?, total_seats = ?, available_seats = ?, fare = ? WHERE train_id = ?',
                [train_number, train_name, source_station_id, destination_station_id, departure_time, arrival_time, total_seats || currentTrain.total_seats, available_seats, fare, trainId]
            );

            await connection.commit();
            res.json({ message: 'Train updated successfully' });
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error updating train:', error);
        res.status(500).json({ error: 'Failed to update train' });
    }
});

// Delete train
app.delete('/api/trains/:id', async (req, res) => {
    try {
        const trainId = req.params.id;
        
        // Check if train has bookings
        const [bookings] = await db.query(
            'SELECT COUNT(*) as count FROM bookings WHERE train_id = ?',
            [trainId]
        );

        if (bookings[0].count > 0) {
            return res.status(400).json({ error: 'Cannot delete train with existing bookings. Delete bookings first.' });
        }

        const [result] = await db.query(
            'DELETE FROM trains WHERE train_id = ?',
            [trainId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Train not found' });
        }

        res.json({ message: 'Train deleted successfully' });
    } catch (error) {
        console.error('Error deleting train:', error);
        res.status(500).json({ error: 'Failed to delete train' });
    }
});

// Update station
app.put('/api/stations/:id', async (req, res) => {
    try {
        const stationId = req.params.id;
        const { station_name, station_code, city, state } = req.body;
        
        if (!station_name || !station_code || !city || !state) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const [result] = await db.query(
            'UPDATE stations SET station_name = ?, station_code = ?, city = ?, state = ? WHERE station_id = ?',
            [station_name, station_code, city, state, stationId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Station not found' });
        }

        res.json({ message: 'Station updated successfully' });
    } catch (error) {
        console.error('Error updating station:', error);
        res.status(500).json({ error: 'Failed to update station' });
    }
});

// Delete station
app.delete('/api/stations/:id', async (req, res) => {
    try {
        const stationId = req.params.id;
        
        // Check if station is used as source or destination
        const [trains] = await db.query(
            'SELECT COUNT(*) as count FROM trains WHERE source_station_id = ? OR destination_station_id = ?',
            [stationId, stationId]
        );

        if (trains[0].count > 0) {
            return res.status(400).json({ error: 'Cannot delete station used by trains. Update or delete trains first.' });
        }

        const [result] = await db.query(
            'DELETE FROM stations WHERE station_id = ?',
            [stationId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Station not found' });
        }

        res.json({ message: 'Station deleted successfully' });
    } catch (error) {
        console.error('Error deleting station:', error);
        res.status(500).json({ error: 'Failed to delete station' });
    }
});

// Get all passengers
app.get('/api/passengers', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM passengers ORDER BY passenger_id DESC');
        res.json(rows);
    } catch (error) {
        console.error('Error fetching passengers:', error);
        res.status(500).json({ error: 'Failed to fetch passengers' });
    }
});

// Get passenger by ID
app.get('/api/passengers/:id', async (req, res) => {
    try {
        const passengerId = req.params.id;
        const [rows] = await db.query('SELECT * FROM passengers WHERE passenger_id = ?', [passengerId]);
        
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Passenger not found' });
        }
        
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching passenger:', error);
        res.status(500).json({ error: 'Failed to fetch passenger' });
    }
});

// 404 handler for API routes (must be before static files)
app.use('/api/*', (req, res) => {
    console.log(`404: API endpoint not found: ${req.method} ${req.originalUrl}`);
    res.status(404).json({ error: 'API endpoint not found' });
});

// Global error handler for API routes
app.use((err, req, res, next) => {
    if (req.path.startsWith('/api')) {
        console.error('API Error:', err);
        res.status(err.status || 500).json({ 
            error: err.message || 'Internal server error',
            details: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    } else {
        next(err);
    }
});

// Static files (must be after API routes)
app.use(express.static(path.join(__dirname, '../public')));

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

