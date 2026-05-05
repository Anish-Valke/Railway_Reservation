const API_BASE_URL = 'http://localhost:3000/api';

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    loadStations();
    setMinDate();
});

// Set minimum date to today
function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('travelDate').setAttribute('min', today);
    document.getElementById('bookTravelDate').setAttribute('min', today);
}

// Tab switching
function showTab(tabName, event) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    
    // Add active class to clicked button
    if (event && event.target) {
        event.target.classList.add('active');
    } else {
        // Fallback: find button by tab name
        document.querySelectorAll('.tab-btn').forEach(btn => {
            if (btn.textContent.includes(tabName === 'search' ? 'Search' : tabName === 'book' ? 'Book' : 'Bookings')) {
                btn.classList.add('active');
            }
        });
    }
    
    // Load bookings if bookings tab is opened
    if (tabName === 'bookings') {
        loadBookings();
    }
}

// Load stations into dropdowns
async function loadStations() {
    try {
        const response = await fetch(`${API_BASE_URL}/stations`);
        const stations = await response.json();
        
        const sourceSelect = document.getElementById('source');
        const destinationSelect = document.getElementById('destination');
        
        stations.forEach(station => {
            const option1 = new Option(`${station.station_name} (${station.station_code})`, station.station_id);
            const option2 = new Option(`${station.station_name} (${station.station_code})`, station.station_id);
            sourceSelect.appendChild(option1);
            destinationSelect.appendChild(option2);
        });
    } catch (error) {
        console.error('Error loading stations:', error);
        showMessage('Error loading stations. Please refresh the page.', 'error');
    }
}

// Search trains
async function searchTrains() {
    const source = document.getElementById('source').value;
    const destination = document.getElementById('destination').value;
    const travelDate = document.getElementById('travelDate').value;
    
    if (!source || !destination || !travelDate) {
        showMessage('Please fill all fields', 'error');
        return;
    }
    
    if (source === destination) {
        showMessage('Source and destination cannot be the same', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/trains/search?source=${source}&destination=${destination}&date=${travelDate}`);
        const trains = await response.json();
        
        const resultsDiv = document.getElementById('trainResults');
        
        if (trains.length === 0) {
            resultsDiv.innerHTML = '<div class="empty-state"><h3>No trains found</h3><p>Please try different stations or date.</p></div>';
            return;
        }
        
        resultsDiv.innerHTML = '<h2>Available Trains</h2>';
        
        trains.forEach(train => {
            const trainCard = createTrainCard(train, travelDate);
            resultsDiv.appendChild(trainCard);
        });
    } catch (error) {
        console.error('Error searching trains:', error);
        showMessage('Error searching trains. Please try again.', 'error');
    }
}

// Create train card element
function createTrainCard(train, travelDate) {
    const card = document.createElement('div');
    card.className = 'train-card';
    
    const seatsClass = train.available_seats > 10 ? '' : train.available_seats > 0 ? 'low' : 'none';
    
    card.innerHTML = `
        <div class="train-header">
            <div class="train-name">${train.train_name}</div>
            <div class="train-number">${train.train_number}</div>
        </div>
        <div class="train-details">
            <div class="detail-item">
                <span class="detail-label">From</span>
                <span class="detail-value">${train.source_station_name}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">To</span>
                <span class="detail-value">${train.destination_station_name}</span>
            </div>


            
              
            <div class="detail-item">
                <span class="detail-label">Arrival</span>
                <span class="detail-value">${formatTime(train.arrival_time)}</span>
            </div>

             <div class="detail-item">
                <span class="detail-label">Departure</span>
                <span class="detail-value">${formatTime(train.departure_time)}</span>
            </div>
            
            
            
            
          
            
        </div>
        <div class="train-footer">
            <div>
                <div class="fare">₹${train.fare}</div>
                <div class="seats ${seatsClass}">${train.available_seats} seats available</div>
            </div>
            <div>
                <strong>Train ID: ${train.train_id}</strong>
                <p style="font-size: 0.9em; color: #666; margin-top: 5px;">Use this ID to book</p>
            </div>
        </div>
    `;
    
    return card;
}

// Book ticket
async function bookTicket() {
    const trainId = document.getElementById('bookTrainId').value;
    const travelDate = document.getElementById('bookTravelDate').value;
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const age = document.getElementById('age').value;
    const gender = document.getElementById('gender').value;
    const email = document.getElementById('email').value;
    const phone = document.getElementById('phone').value;
    
    if (!trainId || !travelDate || !firstName || !lastName || !age || !gender || !phone) {
        showMessage('Please fill all required fields', 'error');
        return;
    }
    
    const passenger = {
        first_name: firstName,
        last_name: lastName,
        age: parseInt(age),
        gender: gender,
        email: email || null,
        phone: phone
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/bookings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                train_id: parseInt(trainId),
                passenger: passenger,
                travel_date: travelDate
            })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage(`Booking confirmed! Booking ID: ${result.booking_id}, Seat Number: ${result.seat_number}, Total Fare: ₹${result.total_fare}`, 'success');
            // Clear form
            document.getElementById('book').querySelector('form')?.reset();
            document.getElementById('bookTrainId').value = '';
            document.getElementById('bookTravelDate').value = '';
            document.getElementById('firstName').value = '';
            document.getElementById('lastName').value = '';
            document.getElementById('age').value = '';
            document.getElementById('gender').value = '';
            document.getElementById('email').value = '';
            document.getElementById('phone').value = '';
        } else {
            showMessage(result.error || 'Booking failed. Please try again.', 'error');
        }
    } catch (error) {
        console.error('Error booking ticket:', error);
        showMessage('Error booking ticket. Please try again.', 'error');
    }
}

// Load bookings
async function loadBookings() {
    try {
        const response = await fetch(`${API_BASE_URL}/bookings`);
        const bookings = await response.json();
        
        const bookingsDiv = document.getElementById('bookingsList');
        
        if (bookings.length === 0) {
            bookingsDiv.innerHTML = '<div class="empty-state"><h3>No bookings found</h3><p>You haven\'t made any bookings yet.</p></div>';
            return;
        }
        
        bookingsDiv.innerHTML = '<h2>All Bookings</h2>';
        
        bookings.forEach(booking => {
            const bookingCard = createBookingCard(booking);
            bookingsDiv.appendChild(bookingCard);
        });
    } catch (error) {
        console.error('Error loading bookings:', error);
        showMessage('Error loading bookings. Please try again.', 'error');
    }
}

// Create booking card element
function createBookingCard(booking) {
    const card = document.createElement('div');
    card.className = 'booking-card';
    card.id = `booking-${booking.booking_id}`;
    
    const cancelButton = booking.booking_status === 'confirmed' 
        ? `<button class="btn-cancel" onclick="cancelBooking(${booking.booking_id})">Cancel Booking</button>`
        : '';
    
    const actionButtons = `
        <div style="display: flex; gap: 10px; margin-top: 15px; justify-content: flex-end;">
            <button class="btn-update" onclick="showUpdateBookingForm(${booking.booking_id})">Update</button>
            <button class="btn-delete" onclick="deleteBooking(${booking.booking_id})">Delete</button>
            ${cancelButton}
        </div>
    `;
    
    card.innerHTML = `
        <div class="train-header">
            <div>
                <div class="train-name">${booking.train_name}</div>
                <div style="color: #666; margin-top: 5px;">Train No: ${booking.train_number}</div>
            </div>
            <div>
                <span class="status ${booking.booking_status}">${booking.booking_status.toUpperCase()}</span>
            </div>
        </div>
        <div class="booking-info">
            <div class="detail-item">
                <span class="detail-label">Booking ID</span>
                <span class="detail-value">#${booking.booking_id}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Passenger</span>
                <span class="detail-value">${booking.first_name} ${booking.last_name}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Route</span>
                <span class="detail-value">${booking.source_station_name} → ${booking.destination_station_name}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Travel Date</span>
                <span class="detail-value" id="travel-date-${booking.booking_id}" data-date="${booking.travel_date}">${formatDate(booking.travel_date)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Seat Number</span>
                <span class="detail-value" id="seat-number-${booking.booking_id}">${booking.seat_number}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Total Fare</span>
                <span class="detail-value">₹${booking.total_fare}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Contact</span>
                <span class="detail-value">${booking.phone}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Booking Date</span>
                <span class="detail-value">${formatDate(booking.booking_date)}</span>
            </div>
        </div>
        ${actionButtons}
    `;
    
    return card;
}

// Cancel booking
async function cancelBooking(bookingId) {
    if (!confirm('Are you sure you want to cancel this booking?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/cancel`, {
            method: 'PUT'
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage('Booking cancelled successfully', 'success');
            loadBookings();
        } else {
            showMessage(result.error || 'Failed to cancel booking', 'error');
        }
    } catch (error) {
        console.error('Error cancelling booking:', error);
        showMessage('Error cancelling booking. Please try again.', 'error');
    }
}

// Show update booking form
async function showUpdateBookingForm(bookingId) {
    const bookingCard = document.getElementById(`booking-${bookingId}`);
    if (!bookingCard) return;

    // Check if form already exists
    const existingForm = bookingCard.querySelector('.update-form');
    if (existingForm) {
        existingForm.remove();
        return;
    }

    // Fetch booking details to get actual date
    try {
        const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`);
        const booking = await response.json();
        
        const currentTravelDate = booking.travel_date || '';
        const currentSeatNumber = booking.seat_number || '';

        // Create form HTML
        const formHtml = `
            <div class="update-form" style="margin-top: 15px; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                <h4 style="margin-bottom: 15px;">Update Booking #${bookingId}</h4>
                <div class="form-group">
                    <label for="update-travel-date-${bookingId}">Travel Date:</label>
                    <input type="date" id="update-travel-date-${bookingId}" value="${currentTravelDate}" required>
                </div>
                <div class="form-group">
                    <label for="update-seat-number-${bookingId}">Seat Number:</label>
                    <input type="number" id="update-seat-number-${bookingId}" value="${currentSeatNumber}" min="1">
                </div>
                <div style="display: flex; gap: 10px; margin-top: 10px;">
                    <button class="btn-primary" onclick="updateBooking(${bookingId})" style="padding: 8px 20px; width: auto;">Save Changes</button>
                    <button class="btn-secondary" onclick="loadBookings()" style="padding: 8px 20px; width: auto;">Cancel</button>
                </div>
            </div>
        `;

        bookingCard.insertAdjacentHTML('beforeend', formHtml);
        
        // Set min date to today
        const dateInput = document.getElementById(`update-travel-date-${bookingId}`);
        if (dateInput) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.setAttribute('min', today);
        }
    } catch (error) {
        console.error('Error loading booking details:', error);
        showMessage('Error loading booking details', 'error');
    }
}

// Update booking
async function updateBooking(bookingId) {
    const travelDateInput = document.getElementById(`update-travel-date-${bookingId}`);
    const seatNumberInput = document.getElementById(`update-seat-number-${bookingId}`);
    
    if (!travelDateInput || !seatNumberInput) {
        showMessage('Form fields not found', 'error');
        return;
    }

    const travelDate = travelDateInput.value;
    const seatNumber = seatNumberInput.value;

    console.log(`Frontend: Updating booking ${bookingId}`, { travelDate, seatNumber });

    if (!travelDate) {
        showMessage('Travel date is required', 'error');
        return;
    }

    try {
        const body = { travel_date: travelDate };
        if (seatNumber && seatNumber.trim() !== '') {
            body.seat_number = parseInt(seatNumber);
        }

        console.log(`Frontend: Sending update request`, body);

        const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 200));
            showMessage('Server returned an error. Please check the server logs.', 'error');
            return;
        }

        const result = await response.json();
        console.log(`Frontend: Update response`, { status: response.status, result });

        if (response.ok) {
            showMessage('Booking updated successfully', 'success');
            // Reload bookings after a short delay to ensure database is updated
            setTimeout(() => {
                loadBookings();
            }, 500);
        } else {
            showMessage(result.error || result.details || 'Failed to update booking', 'error');
        }
    } catch (error) {
        console.error('Error updating booking:', error);
        showMessage(`Error updating booking: ${error.message}`, 'error');
    }
}

// Delete booking
async function deleteBooking(bookingId) {
    if (!confirm('Are you sure you want to DELETE this booking? This action cannot be undone.')) {
        return;
    }

    console.log(`Frontend: Deleting booking ${bookingId}`);

    try {
        const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 200));
            showMessage('Server returned an error. Please check the server logs.', 'error');
            return;
        }

        const result = await response.json();
        console.log(`Frontend: Delete response`, { status: response.status, result });

        if (response.ok) {
            showMessage('Booking deleted successfully', 'success');
            // Reload bookings after a short delay to ensure database is updated
            setTimeout(() => {
                loadBookings();
            }, 500);
        } else {
            showMessage(result.error || result.details || 'Failed to delete booking', 'error');
        }
    } catch (error) {
        console.error('Error deleting booking:', error);
        showMessage(`Error deleting booking: ${error.message}`, 'error');
    }
}

// Show message
function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;
    
    const activeTab = document.querySelector('.tab-content.active');
    activeTab.insertBefore(messageDiv, activeTab.firstChild);
    
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Format time
function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}

