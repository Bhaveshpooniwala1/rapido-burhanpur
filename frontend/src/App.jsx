import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, User, Menu, X, Clock, DollarSign, Phone, LogOut, CreditCard, Car, Calendar, CheckCircle } from 'lucide-react';

const RapidoClone = () => {
  const [userType, setUserType] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentView, setCurrentView] = useState('login');
  const [userData, setUserData] = useState(null);
  
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropLocation, setDropLocation] = useState('');
  const [estimatedFare, setEstimatedFare] = useState(null);
  const [distance, setDistance] = useState(null);
  const [duration, setDuration] = useState(null);
  const [rideStatus, setRideStatus] = useState(null);
  const [activeRide, setActiveRide] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  // Car Rental States
  const [rentalType, setRentalType] = useState('hourly');
  const [rentalDuration, setRentalDuration] = useState(4);
  const [selectedCar, setSelectedCar] = useState(null);
  const [rentalBooking, setRentalBooking] = useState(null);

  const mapRef = useRef(null);
  const [map, setMap] = useState(null);
  const [directionsRenderer, setDirectionsRenderer] = useState(null);

  const burhanpurCenter = { lat: 21.3103, lng: 76.2265 };
  const farePerKm = 7;

  // Car Rental Options
  const carTypes = [
    { 
      id: 1, 
      name: 'Hatchback', 
      model: 'Swift/i20', 
      hourly: 120, 
      daily: 1500, 
      weekly: 9000,
      image: '🚗' 
    },
    { 
      id: 2, 
      name: 'Sedan', 
      model: 'City/Verna', 
      hourly: 180, 
      daily: 2200, 
      weekly: 13000,
      image: '🚙' 
    },
    { 
      id: 3, 
      name: 'SUV', 
      model: 'Creta/Seltos', 
      hourly: 250, 
      daily: 3000, 
      weekly: 18000,
      image: '🚐' 
    }
  ];

  useEffect(() => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=YOUR_GOOGLE_MAPS_API_KEY&libraries=places`;
    script.async = true;
    script.onload = initMap;
    document.head.appendChild(script);
  }, []);

  const initMap = () => {
    if (mapRef.current && !map) {
      const googleMap = new window.google.maps.Map(mapRef.current, {
        center: burhanpurCenter,
        zoom: 13
      });
      setMap(googleMap);
      
      const renderer = new window.google.maps.DirectionsRenderer({
        map: googleMap,
        suppressMarkers: false
      });
      setDirectionsRenderer(renderer);
    }
  };

  const handleLogin = (type, name, phone) => {
    setUserData({ name, phone, type });
    setUserType(type);
    setIsLoggedIn(true);
    setCurrentView(type === 'rider' ? 'home' : 'driver-dashboard');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserType(null);
    setUserData(null);
    setCurrentView('login');
    setActiveRide(null);
    setRideStatus(null);
  };

  const calculateRoute = async () => {
    if (!pickupLocation || !dropLocation || !map) {
      alert('Please enter both locations');
      return;
    }

    const directionsService = new window.google.maps.DirectionsService();
    
    try {
      const result = await directionsService.route({
        origin: pickupLocation + ', Burhanpur, Madhya Pradesh',
        destination: dropLocation + ', Burhanpur, Madhya Pradesh',
        travelMode: window.google.maps.TravelMode.DRIVING
      });

      directionsRenderer.setDirections(result);
      
      const route = result.routes[0].legs[0];
      const distanceInKm = route.distance.value / 1000;
      const durationInMin = Math.ceil(route.duration.value / 60);
      const fare = Math.ceil(distanceInKm * farePerKm);

      setDistance(distanceInKm.toFixed(2));
      setDuration(durationInMin);
      setEstimatedFare(fare);

    } catch (error) {
      alert('Could not calculate route. Please check location names.');
    }
  };

  const bookRide = () => {
    if (!estimatedFare) {
      alert('Please calculate fare first');
      return;
    }
    setShowPayment(true);
  };

  const processPayment = (method) => {
    const ride = {
      id: 'RIDE' + Date.now(),
      pickup: pickupLocation,
      drop: dropLocation,
      fare: estimatedFare,
      distance: distance,
      duration: duration,
      status: 'searching',
      paymentMethod: method,
      bookedAt: new Date().toLocaleTimeString()
    };

    setActiveRide(ride);
    setRideStatus('searching');
    setShowPayment(false);
    setCurrentView('tracking');

    setTimeout(() => {
      setRideStatus('driver-assigned');
      setActiveRide({...ride, driverName: 'Raj Kumar', driverPhone: '9876543210', vehicleNo: 'MP20AB1234'});
    }, 3000);
  };

  const calculateRentalFare = (car, type, duration) => {
    if (type === 'hourly') return car.hourly * duration;
    if (type === 'daily') return car.daily * duration;
    if (type === 'weekly') return car.weekly * duration;
    return 0;
  };

  const bookRental = (car) => {
    const fare = calculateRentalFare(car, rentalType, rentalDuration);
    setSelectedCar({ ...car, fare, type: rentalType, duration: rentalDuration });
    setShowPayment(true);
  };

  const processRentalPayment = (method) => {
    const booking = {
      id: 'RENTAL' + Date.now(),
      car: selectedCar,
      startDate: new Date(),
      duration: rentalDuration,
      type: rentalType,
      fare: selectedCar.fare,
      paymentMethod: method,
      status: 'confirmed'
    };

    setRentalBooking(booking);
    setShowPayment(false);
    alert('Rental booked successfully! You will receive confirmation shortly.');
  };

  const LoginScreen = () => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [selectedType, setSelectedType] = useState('rider');

    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <h1 className="text-3xl font-bold text-center mb-2 text-gray-800">Rapido Burhanpur</h1>
          <p className="text-center text-gray-600 mb-6">Your Ride, Your City</p>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">I am a</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setSelectedType('rider')}
                className={`p-4 rounded-xl border-2 transition ${selectedType === 'rider' ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200'}`}
              >
                <User className="mx-auto mb-2" size={32} />
                <p className="font-semibold">Rider</p>
              </button>
              <button
                onClick={() => setSelectedType('driver')}
                className={`p-4 rounded-xl border-2 transition ${selectedType === 'driver' ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200'}`}
              >
                <Navigation className="mx-auto mb-2" size={32} />
                <p className="font-semibold">Driver</p>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:outline-none"
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:outline-none"
            />
            <button
              onClick={() => name && phone && handleLogin(selectedType, name, phone)}
              className="w-full bg-yellow-500 text-white py-3 rounded-lg font-semibold hover:bg-yellow-600 transition"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  };

  const HomeScreen = () => (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-yellow-500 text-white p-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Rapido Burhanpur</h1>
        <button onClick={handleLogout} className="p-2 hover:bg-yellow-600 rounded-lg">
          <LogOut size={20} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-bold mb-4">Choose Service</h2>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setCurrentView('booking')}
              className="p-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl text-white hover:shadow-lg transition"
            >
              <Navigation size={40} className="mx-auto mb-2" />
              <p className="font-bold">Book Ride</p>
              <p className="text-sm">Quick rides</p>
            </button>
            <button
              onClick={() => setCurrentView('rental')}
              className="p-6 bg-gradient-to-br from-blue-400 to-purple-500 rounded-xl text-white hover:shadow-lg transition"
            >
              <Car size={40} className="mx-auto mb-2" />
              <p className="font-bold">Car Rental</p>
              <p className="text-sm">Hourly/Daily</p>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-bold mb-3">Recent Rides</h3>
          <p className="text-gray-500 text-sm">No recent rides</p>
        </div>
      </div>
    </div>
  );

  const BookingScreen = () => (
    <div className="h-screen flex flex-col">
      <div className="bg-yellow-500 text-white p-4 flex items-center justify-between">
        <button onClick={() => setCurrentView('home')}>
          <X size={24} />
        </button>
        <h1 className="text-xl font-bold">Book a Ride</h1>
        <div className="w-6"></div>
      </div>

      <div className="flex-1 relative">
        <div ref={mapRef} className="w-full h-full"></div>
        
        <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl p-6">
          <h2 className="text-2xl font-bold mb-4">Where to?</h2>
          
          <div className="space-y-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <input
                type="text"
                placeholder="Pickup Location"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <input
                type="text"
                placeholder="Drop Location"
                value={dropLocation}
                onChange={(e) => setDropLocation(e.target.value)}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            onClick={calculateRoute}
            className="w-full bg-yellow-500 text-white py-3 rounded-lg font-semibold hover:bg-yellow-600 transition mb-3"
          >
            Calculate Fare
          </button>

          {estimatedFare && (
            <div className="bg-yellow-50 p-4 rounded-lg mb-3 space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Distance:</span>
                <span className="font-semibold">{distance} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span className="font-semibold">{duration} mins</span>
              </div>
              <div className="flex justify-between text-lg">
                <span className="text-gray-600">Fare:</span>
                <span className="font-bold text-green-600">₹{estimatedFare}</span>
              </div>
              <button
                onClick={bookRide}
                className="w-full bg-green-500 text-white py-3 rounded-lg font-semibold hover:bg-green-600 transition mt-2"
              >
                Proceed to Payment
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const RentalScreen = () => (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-blue-500 text-white p-4 flex items-center justify-between">
        <button onClick={() => setCurrentView('home')}>
          <X size={24} />
        </button>
        <h1 className="text-xl font-bold">Car Rental</h1>
        <div className="w-6"></div>
      </div>

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-bold mb-3">Rental Duration</h3>
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setRentalType('hourly')}
              className={`flex-1 py-2 px-4 rounded-lg ${rentalType === 'hourly' ? 'bg-blue-500 text-white' : 'bg-gray-100'}`}
            >
              Hourly
            </button>
            <button
              onClick={() => setRentalType('daily')}
              className={`flex-1 py-2 px-4 rounded-lg ${rentalType === 'daily' ? 'bg-blue-500 text-white' : 'bg-gray-100'}`}
            >
              Daily
            </button>
            <button
              onClick={() => setRentalType('weekly')}
              className={`flex-1 py-2 px-4 rounded-lg ${rentalType === 'weekly' ? 'bg-blue-500 text-white' : 'bg-gray-100'}`}
            >
              Weekly
            </button>
          </div>

          <div className="flex items-center gap-4">
            <label className="font-semibold">Duration:</label>
            <input
              type="number"
              min="1"
              value={rentalDuration}
              onChange={(e) => setRentalDuration(parseInt(e.target.value))}
              className="flex-1 p-2 border rounded-lg"
            />
            <span className="text-gray-600">
              {rentalType === 'hourly' ? 'hours' : rentalType === 'daily' ? 'days' : 'weeks'}
            </span>
          </div>
        </div>

        <h3 className="font-bold text-lg">Available Cars</h3>

        {carTypes.map(car => (
          <div key={car.id} className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <span className="text-4xl">{car.image}</span>
                <div>
                  <h4 className="font-bold text-lg">{car.name}</h4>
                  <p className="text-gray-600 text-sm">{car.model}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">
                  ₹{calculateRentalFare(car, rentalType, rentalDuration)}
                </p>
                <p className="text-sm text-gray-600">for {rentalDuration} {rentalType === 'hourly' ? 'hrs' : rentalType === 'daily' ? 'days' : 'weeks'}</p>
              </div>
            </div>
            <button
              onClick={() => bookRental(car)}
              className="w-full bg-blue-500 text-white py-3 rounded-lg font-semibold hover:bg-blue-600 transition"
            >
              Book Now
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const PaymentModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Choose Payment</h2>
          <button onClick={() => setShowPayment(false)}>
            <X size={24} />
          </button>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => selectedCar ? processRentalPayment('cash') : processPayment('cash')}
            className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-green-500 transition flex items-center gap-3"
          >
            <DollarSign className="text-green-600" size={32} />
            <div className="text-left">
              <p className="font-bold">Cash</p>
              <p className="text-sm text-gray-600">Pay with cash</p>
            </div>
          </button>

          <button
            onClick={() => {
              alert('Razorpay integration will open payment gateway');
              selectedCar ? processRentalPayment('razorpay') : processPayment('razorpay');
            }}
            className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-blue-500 transition flex items-center gap-3"
          >
            <CreditCard className="text-blue-600" size={32} />
            <div className="text-left">
              <p className="font-bold">Razorpay</p>
              <p className="text-sm text-gray-600">UPI, Cards, Wallets</p>
            </div>
          </button>

          <div className="bg-gray-50 p-4 rounded-lg mt-4">
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Amount to pay:</span>
              <span className="font-bold text-xl">₹{selectedCar ? selectedCar.fare : estimatedFare}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const TrackingScreen = () => (
    <div className="h-screen flex flex-col">
      <div className="bg-yellow-500 text-white p-4">
        <h1 className="text-xl font-bold text-center">Tracking Ride</h1>
      </div>

      <div className="flex-1 relative">
        <div ref={mapRef} className="w-full h-full"></div>
        
        <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl p-6">
          {activeRide && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Ride #{activeRide.id.slice(-6)}</h2>
                <span className="px-3 py-1 rounded-full text-sm font-semibold bg-green-100 text-green-800">
                  {rideStatus}
                </span>
              </div>

              {activeRide.driverName && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="font-bold text-lg">{activeRide.driverName}</p>
                  <p className="text-gray-600">{activeRide.vehicleNo}</p>
                  <p className="text-gray-600 flex items-center gap-2 mt-2">
                    <Phone size={16} />
                    {activeRide.driverPhone}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span>{activeRide.pickup}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span>{activeRide.drop}</span>
                </div>
              </div>

              <div className="flex justify-between text-lg font-semibold border-t pt-4">
                <span>Total Fare:</span>
                <span className="text-green-600">₹{activeRide.fare}</span>
              </div>

              <button
                onClick={() => setCurrentView('home')}
                className="w-full bg-gray-200 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
              >
                Back to Home
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (!isLoggedIn) return <LoginScreen />;
  
  return (
    <>
      {currentView === 'home' && <HomeScreen />}
      {currentView === 'booking' && <BookingScreen />}
      {currentView === 'rental' && <RentalScreen />}
      {currentView === 'tracking' && <TrackingScreen />}
      {showPayment && <PaymentModal />}
    </>
  );
};

export default RapidoClone;