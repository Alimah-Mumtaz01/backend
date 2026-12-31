const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const validate = require("../middleware/validateMiddleware");

const {
    registerSchema,
    googleRegisterSchema,
    loginSchema,
} = require("../validations/authValidation");

router.post(
    "/register",
    validate(registerSchema),
    authController.register
);

router.post(
    "/register/google",
    validate(googleRegisterSchema),
    authController.registerGoogle
);

router.post(
    "/login",
    validate(loginSchema),
    authController.login
);

module.exports = router;