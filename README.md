# Railway Reservation System

A simple web-based railway reservation system built with Node.js, Express, MySQL, and vanilla JavaScript.

## Features

- 🔍 Search trains by source and destination stations
- 🎫 Book train tickets with passenger details
- 📋 View all bookings
- ❌ Cancel bookings
- 💺 Real-time seat availability
- 🎨 Modern and responsive UI

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## Installation

1. **Clone or download this project**

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Set up MySQL database:**
   - Open MySQL command line or MySQL Workbench
   - Run the SQL script to create the database and tables:
   ```bash
   mysql -u root -p < database.sql
   ```
   Or manually execute the contents of `database.sql` in your MySQL client.

4. **Configure database connection:**
   - Open `db.js`
   - Update the database credentials if needed:
   ```javascript
   const dbConfig = {
       host: 'localhost',
       user: 'root',
       password: 'your_password', // Update with your MySQL password
       database: 'railway_reservation',
       // ...
   };
   ```

## Running the Application

1. **Start the server:**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

2. **Open your browser:**
   Navigate to `http://localhost:3000`

## Usage

### Search Trains
1. Go to the "Search Trains" tab
2. Select source and destination stations
3. Choose a travel date
4. Click "Search Trains" to see available trains

### Book Ticket
1. Go to the "Book Ticket" tab
2. Enter the Train ID (from search results)
3. Select travel date
4. Fill in passenger details
5. Click "Confirm Booking"

### View Bookings
1. Go to the "My Bookings" tab
2. View all your bookings
3. Cancel bookings if needed

## Database Schema

- **stations**: Stores railway stations information
- **trains**: Stores train details, routes, and availability
- **passengers**: Stores passenger information
- **bookings**: Stores booking records

## API Endpoints

- `GET /api/stations` - Get all stations
- `GET /api/trains` - Get all trains
- `GET /api/trains/search?source=&destination=&date=` - Search trains
- `GET /api/trains/:id` - Get train by ID
- `POST /api/bookings` - Create a new booking
- `GET /api/bookings` - Get all bookings
- `GET /api/bookings/:id` - Get booking by ID
- `PUT /api/bookings/:id/cancel` - Cancel a booking

## Project Structure

```
railway-reservation/
├── database.sql          # Database schema and sample data
├── server.js            # Express server and API routes
├── db.js                # MySQL database connection
├── package.json         # Node.js dependencies
├── README.md           # This file
└── public/
    ├── index.html      # Frontend HTML
    ├── style.css       # Styling
    └── app.js          # Frontend JavaScript
```

## Notes

- The system uses a simple seat allocation mechanism
- Bookings can be cancelled, which will free up the seat
- Sample data is included in `database.sql` for testing
- Make sure MySQL is running before starting the server

## Troubleshooting

- **Connection Error**: Check if MySQL is running and credentials in `db.js` are correct
- **Port Already in Use**: Change the PORT in `server.js` if 3000 is already in use
- **Database Not Found**: Make sure you've run the `database.sql` script

## License

ISC

