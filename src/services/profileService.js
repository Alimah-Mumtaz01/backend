const { User, Address } = require("../models");
const { geocodeAddress } = require("./geocodingService");

const getProfile = async (id_user) => {
    const user = await User.findByPk(id_user, {
        attributes: [
            "id_user",
            "nama",
            "email",
            "no_hp",
            "role",
            "createdAt",
            "updatedAt",
        ],
        include: [
            {
                model: Address,
                as: "address",
                required: false,
            },
        ],
    });

    if (!user) {
        throw new Error("Data customer tidak ditemukan");
    }

    return user;
};

const savePrimaryAddress = async (id_user, addressData) => {
    const user = await User.findByPk(id_user);

    if (!user) {
        throw new Error("Data customer tidak ditemukan");
    }

    const location = await geocodeAddress(addressData.alamat);

    if (!location) {
        const error = new Error(
            "Alamat tidak ditemukan. Periksa kembali alamat yang dimasukkan."
        );
        error.statusCode = 400;
        throw error;
    }

    const addressValues = {
        ...addressData,
        latitude: location.latitude,
        longitude: location.longitude,
    };

    const [address, created] = await Address.findOrCreate({
        where: { id_user },
        defaults: {
            id_user,
            ...addressValues,
        },
    });

    if (!created) {
        await address.update(addressValues);
    }

    return address;
};

module.exports = {
    getProfile,
    savePrimaryAddress,
};