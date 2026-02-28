const express = require('express');
const validate = require('../middlewares/validate');
const {
  registerSchema,
  requestOtpSchema,
  verifyOtpSchema,
} = require('../validations/authValidation');
const {
  register,
  login,
  verifyOtp,
} = require('../controllers/authController');

const router = express.Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(requestOtpSchema), login);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);

module.exports = router;
