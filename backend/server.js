// backend/server.js - Complete Backend with Payment Gateway & Car Rental

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Razorpay = require('razorpay');
const crypto = require('crypto');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Razorpay Instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_YOUR_KEY_ID',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'YOUR_KEY_SECRET'
});

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/rapido-burhanpur')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

// ==================== SCHEMAS ====================

// User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: String,
  password: String,
  type: { type: String, enum: ['rider', 'driver'], required: true },
  profileImage: String,
  wallet: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Driver Schema
const driverSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vehicleNumber: { type: String, required: true },
  vehicleType: { type: String, enum: ['bike', 'auto'], default: 'bike' },
  licenseNumber: String,
  isOnline: { type: Boolean, default: false },
  currentLocation: { lat: Number, lng: Number },
  rating: { type: Number, default: 5 },
  totalRides: { type: Number, default: 0 },
  todayEarnings: { type: Number, default: 0 },
  totalEarnings: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Ride Schema
const rideSchema = new mongoose.Schema({
  rideId: { type: String, unique: true },
  riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  pickupLocation: { address: String, lat: Number, lng: Number },
  dropLocation: { address: String, lat: Number, lng: Number },
  distance: Number,
  duration: Number,
  fare: Number,
  paymentMethod: { type: String, enum: ['cash', 'razorpay', 'wallet'], default: 'cash' },
  paymentStatus: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  status: { 
    type: String, 
    enum: ['searching', 'accepted', 'ongoing', 'completed', 'cancelled'],
    default: 'searching'
  },
  bookingTime: { type: Date, default: Date.now },
  startTime: Date,
  endTime: Date,
  rating: Number
});

// Car Rental Schema
const carRentalSchema = new mongoose.Schema({
  rentalId: { type: String, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  carType: { type: String, required: true },
  carModel: String,
  rentalType: { type: String, enum: ['hourly', 'daily', 'weekly'], required: true },
  duration: { type: Number, required: true },
  startDate: Date,
  endDate: Date,
  pickupLocation: String,
  fare: Number,
  paymentMethod: { type: String, enum: ['cash', 'razorpay', 'wallet'], default: 'cash' },
  paymentStatus: { type: String, enum: ['pending', 'completed'], default: 'pending' },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  status: { type: String, enum: ['pending', 'confirmed', 'ongoing', 'completed', 'cancelled'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

// Payment Schema
const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['ride', 'rental'], required: true },
  referenceId: String,
  amount: Number,
  method: { type: String, enum: ['cash', 'razorpay', 'wallet'] },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  razorpaySignature: String,
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Driver = mongoose.model('Driver', driverSchema);
const Ride = mongoose.model('Ride', rideSchema);
const CarRental = mongoose.model('CarRental', carRentalSchema);
const Payment = mongoose.model('Payment', paymentSchema);

// ==================== MIDDLEWARE ====================

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, phone, email, password, type, vehicleNumber } = req.body;

    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({ error: 'Phone number already registered' });
    }

    const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;
    const user = new User({ name, phone, email, password: hashedPassword, type });
    await user.save();

    if (type === 'driver') {
      const driver = new Driver({
        userId: user._id,
        vehicleNumber: vehicleNumber || 'MP20AB' + Math.floor(1000 + Math.random() * 9000)
      });
      await driver.save();
    }

    const token = jwt.sign(
      { userId: user._id, type: user.type },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '30d' }
    );

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: { id: user._id, name: user.name, phone: user.phone, type: user.type }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { phone } = req.body;

    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const token = jwt.sign(
      { userId: user._id, type: user.type },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '30d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, phone: user.phone, type: user.type, wallet: user.wallet }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// ==================== PAYMENT ROUTES ====================

// Create Razorpay Order
app.post('/api/payment/create-order', authenticateToken, async (req, res) => {
  try {
    const { amount, currency = 'INR', type, referenceId } = req.body;

    const options = {
      amount: amount * 100, // Convert to paise
      currency,
      receipt: `receipt_${Date.now()}`,
      notes: {
        userId: req.user.userId,
        type,
        referenceId
      }
    };

    const order = await razorpay.orders.create(options);

    // Save payment record
    const payment = new Payment({
      userId: req.user.userId,
      type,
      referenceId,
      amount,
      method: 'razorpay',
      razorpayOrderId: order.id,
      status: 'pending'
    });
    await payment.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Verify Razorpay Payment
app.post('/api/payment/verify', authenticateToken, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, type, referenceId } = req.body;

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'YOUR_KEY_SECRET')
      .update(sign.toString())
      .digest('hex');

    if (razorpay_signature === expectedSign) {
      // Update payment record
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        { 
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          status: 'completed'
        }
      );

      // Update ride or rental based on type
      if (type === 'ride') {
        await Ride.findOneAndUpdate(
          { rideId: referenceId },
          { 
            paymentStatus: 'completed',
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id
          }
        );
      } else if (type === 'rental') {
        await CarRental.findOneAndUpdate(
          { rentalId: referenceId },
          { 
            paymentStatus: 'completed',
            status: 'confirmed',
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id
          }
        );
      }

      res.json({ message: 'Payment verified successfully', verified: true });
    } else {
      res.status(400).json({ error: 'Payment verification failed', verified: false });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// ==================== RIDE ROUTES ====================

app.post('/api/rides/book', authenticateToken, async (req, res) => {
  try {
    const { pickupLocation, dropLocation, distance, duration, fare, paymentMethod } = req.body;

    const rideId = 'RIDE' + Date.now();
    
    const ride = new Ride({
      rideId,
      riderId: req.user.userId,
      pickupLocation,
      dropLocation,
      distance,
      duration,
      fare,
      paymentMethod,
      paymentStatus: paymentMethod === 'cash' ? 'pending' : 'pending',
      status: 'searching'
    });

    await ride.save();

    res.status(201).json({ message: 'Ride booked successfully', ride });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ error: 'Failed to book ride' });
  }
});

app.get('/api/rides/user/:userId', authenticateToken, async (req, res) => {
  try {
    const rides = await Ride.find({ riderId: req.params.userId })
      .sort({ bookingTime: -1 })
      .limit(10);
    
    res.json(rides);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch rides' });
  }
});

// ==================== CAR RENTAL ROUTES ====================

app.post('/api/rental/book', authenticateToken, async (req, res) => {
  try {
    const { carType, carModel, rentalType, duration, startDate, pickupLocation, fare, paymentMethod } = req.body;

    const rentalId = 'RENTAL' + Date.now();
    
    const rental = new CarRental({
      rentalId,
      userId: req.user.userId,
      carType,
      carModel,
      rentalType,
      duration,
      startDate: startDate || new Date(),
      pickupLocation,
      fare,
      paymentMethod,
      paymentStatus: paymentMethod === 'cash' ? 'pending' : 'pending',
      status: 'pending'
    });

    await rental.save();

    res.status(201).json({ message: 'Rental booked successfully', rental });
  } catch (error) {
    console.error('Rental booking error:', error);
    res.status(500).json({ error: 'Failed to book rental' });
  }
});

app.get('/api/rental/user/:userId', authenticateToken, async (req, res) => {
  try {
    const rentals = await CarRental.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json(rentals);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch rentals' });
  }
});

// ==================== WALLET ROUTES ====================

app.post('/api/wallet/add-money', authenticateToken, async (req, res) => {
  try {
    const { amount } = req.body;

    await User.findByIdAndUpdate(
      req.user.userId,
      { $inc: { wallet: amount } }
    );

    res.json({ message: 'Money added successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add money' });
  }
});

app.get('/api/wallet/balance', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('wallet');
    res.json({ balance: user.wallet });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch balance' });
  }
});

// ==================== DRIVER ROUTES ====================

app.put('/api/drivers/status', authenticateToken, async (req, res) => {
  try {
    const { isOnline } = req.body;

    const driver = await Driver.findOneAndUpdate(
      { userId: req.user.userId },
      { isOnline },
      { new: true }
    );

    res.json({ message: 'Status updated', driver });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

app.get('/api/drivers/earnings', authenticateToken, async (req, res) => {
  try {
    const driver = await Driver.findOne({ userId: req.user.userId });
    
    const rides = await Ride.find({ 
      driverId: req.user.userId,
      status: 'completed'
    }).sort({ endTime: -1 }).limit(20);

    res.json({
      todayEarnings: driver.todayEarnings,
      totalEarnings: driver.totalEarnings,
      totalRides: driver.totalRides,
      rides
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch earnings' });
  }
});

// ==================== ADMIN ROUTES ====================

app.get('/api/admin/stats', authenticateToken, async (req, res) => {
  try {
    const totalRiders = await User.countDocuments({ type: 'rider' });
    const totalDrivers = await User.countDocuments({ type: 'driver' });
    const totalRides = await Ride.countDocuments();
    const totalRentals = await CarRental.countDocuments();
    
    const todayRides = await Ride.countDocuments({
      bookingTime: { $gte: new Date().setHours(0, 0, 0, 0) }
    });

    res.json({
      totalRiders,
      totalDrivers,
      totalRides,
      totalRentals,
      todayRides
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ==================== HEALTH CHECK ====================

app.get('/', (req, res) => {
  res.json({ 
    message: 'Rapido Burhanpur API',
    version: '2.0.0',
    features: ['Rides', 'Car Rental', 'Payments', 'Wallet'],
    status: 'active'
  });
});

// ==================== START SERVER ====================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║   🚀 Rapido Burhanpur Server v2.0    ║
  ║   📡 Port: ${PORT}                       ║
  ║   💳 Payment: Razorpay Enabled       ║
  ║   🚗 Car Rental: Available           ║
  ╚══════════════════════════════════════╝
  `);
});

module.exports = app;