// Test script to verify database updates work
const mysql = require('mysql2');

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'railway',
    database: 'railway_reservation',
};

const connection = mysql.createConnection(dbConfig);

connection.connect((err) => {
    if (err) {
        console.error('Error connecting:', err);
        process.exit(1);
    }
    
    console.log('Connected to MySQL\n');
    
    // Test update
    const testBookingId = 1; // Change this to an existing booking ID
    const newTravelDate = '2025-12-25';
    const newSeatNumber = 5;
    
    console.log(`Testing update for booking ID: ${testBookingId}`);
    console.log(`New travel date: ${newTravelDate}`);
    console.log(`New seat number: ${newSeatNumber}\n`);
    
    // First, check if booking exists
    connection.query('SELECT * FROM bookings WHERE booking_id = ?', [testBookingId], (err, results) => {
        if (err) {
            console.error('Error:', err);
            connection.end();
            return;
        }
        
        if (results.length === 0) {
            console.log('❌ Booking not found. Please use an existing booking ID.');
            connection.end();
            return;
        }
        
        console.log('Current booking data:');
        console.log(results[0]);
        console.log('\n');
        
        // Perform update
        connection.query(
            'UPDATE bookings SET travel_date = ?, seat_number = ? WHERE booking_id = ?',
            [newTravelDate, newSeatNumber, testBookingId],
            (err, results) => {
                if (err) {
                    console.error('Update error:', err);
                    connection.end();
                    return;
                }
                
                console.log(`Update result: ${results.affectedRows} rows affected`);
                
                if (results.affectedRows > 0) {
                    // Verify update
                    connection.query('SELECT * FROM bookings WHERE booking_id = ?', [testBookingId], (err, results) => {
                        if (err) {
                            console.error('Error:', err);
                        } else {
                            console.log('\n✅ Updated booking data:');
                            console.log(results[0]);
                        }
                        connection.end();
                    });
                } else {
                    console.log('❌ No rows were updated');
                    connection.end();
                }
            }
        );
    });
});

