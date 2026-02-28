const Joi = require('joi');

const email = Joi.string().trim().email().max(320);
const phone = Joi.string()
  .trim()
  .pattern(/^\+?[0-9\s()-]{8,20}$/)
  .required();

const name = Joi.string().trim().min(2).max(100).required();
const password = Joi.string().trim().min(6).max(128).required();
const otp = Joi.string().trim().pattern(/^\d{4,8}$/).required();
const otpChannel = Joi.string().valid('email', 'phone');

const registerSchema = Joi.object({
  name,
  email: email.required(),
  password,
  phone,
});

const requestOtpSchema = Joi.object({
  email: email.required(),
  password,
  channel: otpChannel.optional(),
});

const verifyOtpSchema = Joi.object({
  email: email.required(),
  otp,
});

module.exports = {
  registerSchema,
  requestOtpSchema,
  verifyOtpSchema,
};
