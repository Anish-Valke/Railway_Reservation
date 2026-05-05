// Quick script to check if bookings are being inserted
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
    
    // Check bookings
    connection.query('SELECT COUNT(*) as count FROM bookings', (err, results) => {
        if (err) {
            console.error('Error:', err);
            connection.end();
            return;
        }
        console.log(`Total bookings: ${results[0].count}`);
    });
    
    // Show recent bookings
    connection.query(`
        SELECT 
            b.booking_id,
            b.booking_date,
            b.travel_date,
            b.seat_number,
            b.booking_status,
            t.train_name,
            p.first_name,
            p.last_name,
            p.phone
        FROM bookings b
        JOIN trains t ON b.train_id = t.train_id
        JOIN passengers p ON b.passenger_id = p.passenger_id
        ORDER BY b.booking_id DESC
        LIMIT 10
    `, (err, results) => {
        if (err) {
            console.error('Error:', err);
        } else {
            console.log('\nRecent bookings:');
            console.table(results);
        }
        connection.end();
    });
});


