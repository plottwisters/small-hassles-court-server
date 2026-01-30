import dotenv from 'dotenv';

if (dotenv.config({ quiet: true }).error) {
    throw new Error("No .env file found");
}

process.env.NODE_ENV = process.env.NODE_ENV || 'dev';
export const config = {
    PORT_NUMBER: process.env.PORT_NUMBER || 4000,
    REDIS_PORT: process.env.REDIS_PORT
};