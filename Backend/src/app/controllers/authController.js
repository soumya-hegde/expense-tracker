const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const {
  createOtp,
  sendOtpEmail,
  sendOtpSms,
  verifyOtp,
} = require('../services/otpService');

function toE164(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (!cleaned) return '';

  if (cleaned.startsWith('+')) {
    return cleaned;
  }

  const digits = cleaned.replace(/\D/g, '');
  if (digits.length === 10) {
    // Default to India if user entered a local 10-digit mobile number.
    return `+91${digits}`;
  }
  if (digits.length >= 11 && digits.length <= 15) {
    return `+${digits}`;
  }
  return cleaned;
}

async function register(req, res) {
  try {
    const { name, email, password, phone } = req.body;

    const normalizedEmail = email.toLowerCase();
    const normalizedPhone = toE164(phone);

    let existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: normalizedPhone }]
    });

    if (existing) {
      if (existing.email === normalizedEmail) {
        return res.status(409).json({ message: 'Email already registered' });
      }
      return res.status(409).json({ message: 'Phone already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
    });

    return res.status(201).json({
      message: 'User registered successfully',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function login(req, res) {
  try {
    const { email, password, channel } = req.body;
    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const { otp } = await createOtp(user._id);
    const chosenChannel = channel || 'email';

    if (chosenChannel === 'email') {
      try {
        await sendOtpEmail(user.email, otp);
        return res.json({ message: 'OTP sent via email', sentTo: ['email'] });
      } catch (e) {
        console.log('Failed to send email OTP', e);
        return res.status(500).json({ message: 'Failed to send OTP via email' });
      }
    }

    try {
      const phoneForSms = toE164(user.phone);
      await sendOtpSms(phoneForSms, otp);
      return res.json({ message: 'OTP sent via phone', sentTo: ['phone'] });
    } catch (e) {
      console.log('Failed to send sms OTP', e);
      // Twilio 21266: To and From cannot be the same number.
      if (e && (e.code === 21266 || String(e.message || '').includes('cannot be the same'))) {
        return res.status(400).json({
          message:
            'Phone OTP failed: TWILIO_FROM cannot be the same as the registered phone number. Set a different Twilio sender number in Backend/.env.',
        });
      }
      return res.status(500).json({
        message:
          'Failed to send OTP via phone. Ensure number is valid with country code and Twilio is configured.',
        details: e.message,
      });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function verifyOtpHandler(req, res) {
  try {
    const { email, otp } = req.body;
    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const result = await verifyOtp(user._id, otp);
    if (!result.ok) {
      return res.status(400).json({ message: result.reason });
    }

    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured');
      return res.status(500).json({ message: 'Server auth is not configured' });
    }

    const token = jwt.sign(
      { sub: user._id.toString(), email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
}

module.exports = {
  register,
  login,
  verifyOtp: verifyOtpHandler,
};
