/*James Letts
Database Management Systems
12/04/2026
Final Project*/

// mysql.js - The Database Connection Pool Module

const e = require('express');
const { DB_HOST, DB_USER, DB_PASSWORD, 
        DB_PATH, DB_CONNECTION_LIMIT, DB_QUEUE_LIMIT
} = require('./envParse.js');

console.log(DB_HOST);
const mysql = require('mysql2/promise');
// Configuration details
const dbConfig = {
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD, // !! CHANGE THIS TO YOUR ACTUAL PASSWORD !!
    database: DB_PATH,
    // Connection Pool settings are optional but good practice
    waitForConnections: true, 
    connectionLimit: DB_CONNECTION_LIMIT,
    queueLimit: DB_QUEUE_LIMIT
};

// Create and export the connection pool
const pool = mysql.createPool(dbConfig);

// A simple check to ensure the pool is working on startup
pool.getConnection()
    .then(connection => {
        console.log("Database Pool: MySQL connection successful and pool established.");
        connection.release(); // Release the test connection immediately
    })
    .catch(err => {
        console.error("Database Pool Error: Could not connect to MySQL! Check credentials and if the server is running.", err.message);
    });


// Functions to interact with the Database

// Get the password and salt from a Database
async function getPassword(email) {
    console.log("Getting Password");
    try {
        const [rows] = await pool.execute(
            `SELECT psswrd
             FROM organizer
             WHERE email = ?`,
            [email]
        );
        if (rows.length === 0) {
            return null;
        }
        console.log(rows);
        return rows[0].psswrd;
    } catch (err) {
        console.error("Password Error:", err);
        return -1;
    }
}

//Add a new user to the database
async function createUser(name, phone, email, company, password){
    console.log("Creating User");
    try{
        //execute an SQL query to add a new user with name, phone, email, and pswd
        const [result] = await pool.execute(
            `INSERT INTO organizer (organizerName, phone, email, company, psswrd) 
            VALUES (?, ?, ?, ?, ?)`, 
            [name, phone, email, company, password]);

        return result;

    }catch (err){
        console.error("Create User Error:", err);
        return -1;
    }
}

//Retrieve a user via their userID
async function getUserByID(organizerID){
    console.log("Getting User Via ID");
    try{
        //execute an SQL query that selects userID, username, and email for a specific userID
        const [rows] = await pool.execute(
            `SELECT organizerID, email
            FROM organizer 
            WHERE organizerID = ?`, 
            [organizerID]);
        //if found, the first row is returned
        //if not, null is returned
        return rows[0] || -1;
    }catch (err){
        console.error("Get User Error:", err);
        return -1;
    }
}

async function getUserID(email) {
    try {
        const [rows] = await pool.execute(
            `SELECT organizerID
             FROM organizer
             WHERE email = ?`,
            [email]
        );

        return rows[0]?.organizerID || null;

    } catch (err) {
        console.error("Get User Error:", err);
        return -1;
    }
}
async function getName(organizerID) {
    try {
        const [rows] = await pool.execute(
            `SELECT organizerName
             FROM organizer
             WHERE organizerID = ?`,
            [organizerID]
        );

        return rows[0]?.organizerName || null;

    } catch (err) {
        console.error("Get User Error:", err);
        return -1;
    }
}
async function createEvent(eventName, eventTime, eventDate, itinerary, category, address, maxOcc, organizerID){
    console.log("Creating User");
    try{
        //execute an SQL query to add a new user with name, phone, email, and pswd
        const [result] = await pool.execute(
            `INSERT INTO eventlist (eventName, eventTime, eventDate, itinerary, category, address, maxOcc, organizerID) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, 
            [eventName, eventTime, eventDate, itinerary, category, address, maxOcc, organizerID]);

        return result;

    }catch (err){
        console.error("Create User Error:", err);
        return -1;
    }
}

module.exports = {
    pool,
    getPassword,
    createUser,
    getUserByID,
    getUserID,
    getName,
    createEvent
};
