const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const User = sequelize.define('User', {
    id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true
    },
    referral_code: {
        type: DataTypes.STRING(20),
        allowNull: true,
    },

    referrer_id: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    country_code: {
        type: DataTypes.STRING(5),
        allowNull: false,
        comment: 'e.g., +91, +1, +44'
    },
    mobile: {
        type: DataTypes.STRING(15),
        allowNull: false
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    email: {
        type: DataTypes.STRING(100),
        allowNull: false 
    },
    password: {
        type: DataTypes.STRING(255),
        allowNull: true,
        comment: 'Hashed password'
    },
    gender: {
        type: DataTypes.ENUM('male', 'female', 'other', 'prefer_not_to_say'),
        allowNull: true
    },
    remember_token: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: 'Token for remember me functionality'
    },
    profile: {
        type: DataTypes.STRING(255),
        allowNull: true,
        comment: 'Profile image filename'
    },
    created_at: {
        type: DataTypes.DATE,
        allowNull: false
    },
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false
    },
    status: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
        comment: '1=active, 0=inactive'
    }
}, {
    tableName: 'users',
    timestamps: false,
    indexes: [
        {
            unique: false,
            fields: ['country_code', 'mobile']
        }
    ]
});
module.exports = User;