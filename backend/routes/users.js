const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');

const router = express.Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.LOGIN_LIMIT) || 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { status: false, message: 'Too many login attempts. Please try again in 15 minutes.' } });
const signupLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: Number(process.env.SIGNUP_LIMIT) || 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { status: false, message: 'Too many signup attempts. Please try again in 15 minutes.' } });

router.post('/signup', signupLimit, async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};
    if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ status: false, message: 'Username, email and password are required.' });
    if (username.trim().length < 3 || username.trim().length > 30) return res.status(400).json({ status: false, message: 'Username must be 3 to 30 characters.' });
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return res.status(400).json({ status: false, message: 'Enter a valid email address.' });
    if (password.length < 6) return res.status(400).json({ status: false, message: 'Password must be at least 6 characters.' });
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();
    const existing = await User.findOne({ $or: [{ email: normalizedEmail }, { username: normalizedUsername }] });
    if (existing) return res.status(409).json({ status: false, message: 'Username or email already exists.' });
    const user = await new User({ username: normalizedUsername, email: normalizedEmail, password }).save();
    res.status(201).json({ status: true, message: 'Account created successfully.', user_id: user._id });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ status: false, message: 'Username or email already exists.' });
    next(error);
  }
});

router.post('/login', loginLimit, async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};
    if ((!username && !email) || typeof password !== 'string' || !password) return res.status(400).json({ status: false, message: 'Enter your username or email and password.' });
    const query = email ? { email: String(email).trim().toLowerCase() } : { username: String(username).trim() };
    const user = await User.findOne(query).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ status: false, message: 'Invalid username/email or password.' });
    const token = jwt.sign({ userId: user._id.toString(), username: user.username }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });
    res.status(200).json({ status: true, message: 'Login successful.', token, jwt_token: token, user: { id: user._id, username: user.username, email: user.email } });
  } catch (error) { next(error); }
});

module.exports = router;
