const nodemailer = require('nodemailer');
const twilio = require('twilio');
const Otp = require('../models/Otp');

function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getOtpExpiry() {
  return new Date(Date.now() + 60 * 1000);
}

function buildTransporter() {
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: String(process.env.EMAIL_SECURE || 'false') === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

function buildTwilioClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    return null;
  }

  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

async function createOtp(userId) {
  const otp = generateOtp();
  const expiresAt = getOtpExpiry();

  await Otp.deleteMany({ userId });
  await Otp.create({ userId, otp, expiresAt });

  return { otp, expiresAt };
}

async function sendOtpEmail(email, otp) {
  const transporter = buildTransporter();
  const emailFrom = process.env.EMAIL_FROM || process.env.EMAIL_USER;

  if (!transporter || !emailFrom) {
    throw new Error('Email configuration is missing');
  }

  await transporter.sendMail({
    from: emailFrom,
    to: email,
    subject: 'Your OTP Code',
    text: `Your OTP is ${otp}. It expires in 1 minute.`,
  });
}

async function sendOtpSms(phone, otp) {
  const twilioClient = buildTwilioClient();
  const smsFrom = process.env.TWILIO_FROM;

  if (!twilioClient || !smsFrom) {
    throw new Error('Twilio configuration is missing');
  }

  await twilioClient.messages.create({
    body: `Your OTP is ${otp}. It expires in 1 minute.`,
    from: smsFrom,
    to: phone,
  });
}

async function verifyOtp(userId, otp) {
  const record = await Otp.findOne({ userId, otp }).sort({ createdAt: -1 });

  if (!record) {
    return { ok: false, reason: 'Invalid OTP' };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: 'OTP expired' };
  }

  await Otp.deleteOne({ _id: record._id });
  return { ok: true };
}

module.exports = {
  createOtp,
  sendOtpEmail,
  sendOtpSms,
  verifyOtp,
};
