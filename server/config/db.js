const { Sequelize } = require('sequelize');
const sequelize     = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        dialect: process.env.DB_DIALECT || 'mysql',
        logging: process.env.NODE_ENV === 'development' ? console.log : false,
        timezone: '+05:30', // IST timezone
        dialectOptions: {
            dateStrings: true,
            typeCast: true,
            timezone: '+05:30', 
        },
        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000
        },
        define: {
            timestamps: true,
            underscored: false,
        }
    }
);
module.exports = { sequelize, Sequelize };