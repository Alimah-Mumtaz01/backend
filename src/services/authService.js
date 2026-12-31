const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");

const { User, sequelize } = require("../models");
const env = require("../config/env");

const googleClient = new OAuth2Client(env.google.clientId);

const register = async ({ nama, email, no_hp, password }) => {
    const transaction = await sequelize.transaction();

    try {
        const existingUser = await User.findOne({
            where: {
                email,
            },
            transaction,
        });

        if (existingUser) {
            const error = new Error("Email sudah terdaftar");
            error.statusCode = 409;
            throw error;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create(
            {
                nama,
                email,
                no_hp,
                password: hashedPassword,
                role: "user",
            },
            {
                transaction,
            }
        );

        await transaction.commit();

        return {
            id_user: user.id_user,
            nama: user.nama,
            email: user.email,
            no_hp: user.no_hp,
            role: user.role,
        };
    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};

const registerWithGoogle = async ({ credential, no_hp, password }) => {
    if (!env.google.clientId) {
        const error = new Error(
            "Konfigurasi Google Client ID belum tersedia"
        );
        error.statusCode = 500;
        throw error;
    }

    let googlePayload;

    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: env.google.clientId,
        });

        googlePayload = ticket.getPayload();
    } catch (googleError) {
        const error = new Error(
            "Token Google tidak valid atau sudah kedaluwarsa"
        );
        error.statusCode = 401;
        throw error;
    }

    if (
        !googlePayload ||
        !googlePayload.email ||
        !googlePayload.name
    ) {
        const error = new Error(
            "Informasi akun Google tidak lengkap"
        );
        error.statusCode = 400;
        throw error;
    }

    if (googlePayload.email_verified !== true) {
        const error = new Error(
            "Email Google belum terverifikasi"
        );
        error.statusCode = 403;
        throw error;
    }

    const nama = googlePayload.name.trim();
    const email = googlePayload.email.trim().toLowerCase();

    const transaction = await sequelize.transaction();

    try {
        const existingUser = await User.findOne({
            where: {
                email,
            },
            transaction,
        });

        if (existingUser) {
            const error = new Error(
                "Email Google sudah terdaftar di SoeSweet. Silakan login."
            );
            error.statusCode = 409;
            throw error;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create(
            {
                nama,
                email,
                no_hp,
                password: hashedPassword,
                role: "user",
            },
            {
                transaction,
            }
        );

        await transaction.commit();

        return {
            id_user: user.id_user,
            nama: user.nama,
            email: user.email,
            no_hp: user.no_hp,
            role: user.role,
        };
    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        throw error;
    }
};

const login = async ({ email, password }) => {
    try {
        const user = await User.findOne({
            where: {
                email,
            },
        });

        if (!user) {
            const error = new Error("Email atau password salah");
            error.statusCode = 401;
            throw error;
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            const error = new Error("Email atau password salah");
            error.statusCode = 401;
            throw error;
        }

        const token = jwt.sign(
            {
                id_user: user.id_user,
                email: user.email,
                role: user.role,
            },
            env.jwt.secret,
            {
                expiresIn: env.jwt.expiresIn,
            }
        );

        return {
            token,
            user: {
                id_user: user.id_user,
                nama: user.nama,
                email: user.email,
                no_hp: user.no_hp,
                role: user.role,
            },
        };
    } catch (error) {
        throw error;
    }
};

module.exports = {
    register,
    registerWithGoogle,
    login,
};