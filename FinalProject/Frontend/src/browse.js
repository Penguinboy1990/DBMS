/*James Letts
Database Management Systems
12/04/2026
Final Project*/

const express = require("express");
const router = express.Router();

const connect = require("./connect.js");
const pool = connect.pool;

console.log("Browse database pool loaded:", !!pool);

// GET: Retrieve all events
router.get("/events", async (req, res) => {
    try {
        const [events] = await pool.execute(`
            SELECT
                e.eventID,
                e.eventName,
                e.eventTime,
                e.eventDate,
                e.itinerary,
                e.category,
                e.address,
                e.maxOcc,
                e.organizerID,
                o.organizerName,
                COALESCE(SUM(g.partySize), 0) AS guestCount

            FROM eventlist e

            LEFT JOIN organizer o
                ON e.organizerID = o.organizerID

            LEFT JOIN guestlist g
                ON e.eventID = g.eventID

            GROUP BY
                e.eventID,
                e.eventName,
                e.eventTime,
                e.eventDate,
                e.itinerary,
                e.category,
                e.address,
                e.maxOcc,
                e.organizerID,
                o.organizerName

            ORDER BY e.eventDate ASC, e.eventTime ASC
        `);

        res.json({
            success: true,
            events: events
        });

    } catch (err) {
        console.error("Get Events Error:", err);

        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});


// GET: Retrieve all guests for a particular event
router.get("/guests/:eventID", async (req, res) => {
    try {
        const eventID = Number(req.params.eventID);

        if (!Number.isInteger(eventID) || eventID <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const [guests] = await pool.execute(
            `SELECT guestID, partyName, partySize
             FROM guestlist
             WHERE eventID = ?
             ORDER BY guestID ASC`,
            [eventID]
        );

        res.json({
            success: true,
            guests: guests
        });

    } catch (err) {
        console.error("Get Guests Error:", err);

        res.status(500).json({
            success: false,
            message: "Error retrieving guest list."
        });
    }
});


// POST: Add a guest to an event
router.post("/addGuest", async (req, res) => {
    try {
        const { eventID, partyName, partySize } = req.body;

        const parsedEventID = Number(eventID);
        const parsedPartySize = Number(partySize);

        if (
            !Number.isInteger(parsedEventID) ||
            parsedEventID <= 0 ||
            typeof partyName !== "string" ||
            !partyName.trim() ||
            !Number.isInteger(parsedPartySize) ||
            parsedPartySize <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid party name and party size."
            });
        }

        // Check that the event exists and retrieve its capacity.
        const [events] = await pool.execute(
            `SELECT eventID, maxOcc
             FROM eventlist
             WHERE eventID = ?`,
            [parsedEventID]
        );

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        // Calculate current occupancy.
        const [occupancy] = await pool.execute(
            `SELECT COALESCE(SUM(partySize), 0) AS guestCount
             FROM guestlist
             WHERE eventID = ?`,
            [parsedEventID]
        );

        const currentCount = Number(occupancy[0].guestCount);
        const maxOcc = Number(events[0].maxOcc);

        if (currentCount + parsedPartySize > maxOcc) {
            return res.status(400).json({
                success: false,
                message: "Not enough available spaces for this party.",
                available: Math.max(0, maxOcc - currentCount)
            });
        }

        // Insert guest. guestID automatically increments.
        const [result] = await pool.execute(
            `INSERT INTO guestlist (partySize, partyName, eventID)
             VALUES (?, ?, ?)`,
            [parsedPartySize, partyName.trim(), parsedEventID]
        );

        res.json({
            success: true,
            message: "Guest successfully added!",
            guestID: result.insertId
        });

    } catch (err) {
        console.error("Add Guest Error:", err);

        res.status(500).json({
            success: false,
            message: "Error adding guest."
        });
    }
});
// Make sure the user is logged in.
function requireLogin(req, res, next) {
    if (!req.session || !req.session.organizerID) {
        return res.status(401).json({
            success: false,
            message: "You must be logged in."
        });
    }

    next();
}


// Get only the events created by the logged-in organizer.
router.get("/my-events", requireLogin, async (req, res) => {
    try {
        const organizerID = req.session.organizerID;

        const [events] = await pool.execute(
            `SELECT eventID, eventName, eventTime, eventDate,
                    itinerary, category, address, maxOcc
             FROM eventlist
             WHERE organizerID = ?
             ORDER BY eventDate, eventTime`,
            [organizerID]
        );

        res.json({
            success: true,
            events: events
        });

    } catch (error) {
        console.error("My Events Error:", error);
        res.status(500).json({
            success: false,
            message: "Could not load your events."
        });
    }
});


// Get one event, but only if the logged-in user owns it.
router.get("/events/:eventID", requireLogin, async (req, res) => {
    try {
        const eventID = req.params.eventID;
        const organizerID = req.session.organizerID;

        const [events] = await pool.execute(
            `SELECT eventID, eventName, eventTime, eventDate,
                    itinerary, category, address, maxOcc
             FROM eventlist
             WHERE eventID = ? AND organizerID = ?`,
            [eventID, organizerID]
        );

        if (events.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Event not found."
            });
        }

        res.json({
            success: true,
            event: events[0]
        });

    } catch (error) {
        console.error("Get Event Error:", error);
        res.status(500).json({
            success: false,
            message: "Could not retrieve event."
        });
    }
});


// Update an event in MySQL, only if the logged-in user owns it.
router.put("/events/:eventID", requireLogin, async (req, res) => {
    try {
        const eventID = req.params.eventID;
        const organizerID = req.session.organizerID;

        const {
            eventName,
            eventTime,
            eventDate,
            itinerary,
            category,
            address,
            maxOcc
        } = req.body;

        if (
            !eventName || !eventTime || !eventDate ||
            !category || !address ||
            !Number.isInteger(Number(maxOcc)) || Number(maxOcc) < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid event information."
            });
        }

        const [result] = await pool.execute(
            `UPDATE eventlist
             SET eventName = ?,
                 eventTime = ?,
                 eventDate = ?,
                 itinerary = ?,
                 category = ?,
                 address = ?,
                 maxOcc = ?
             WHERE eventID = ? AND organizerID = ?`,
            [
                eventName,
                eventTime,
                eventDate,
                itinerary || "",
                category,
                address,
                Number(maxOcc),
                eventID,
                organizerID
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not own it."
            });
        }

        res.json({
            success: true,
            message: "Event updated successfully."
        });

    } catch (error) {
        console.error("Update Event Error:", error);
        res.status(500).json({
            success: false,
            message: "Could not update event."
        });
    }
});


// Delete an event, only if the logged-in user owns it.
router.delete("/events/:eventID", requireLogin, async (req, res) => {
    try {
        const eventID = req.params.eventID;
        const organizerID = req.session.organizerID;

        await pool.execute(
            `DELETE FROM guestlist
             WHERE eventID = ?`,
            [eventID]
        );

        const [result] = await pool.execute(
            `DELETE FROM eventlist
             WHERE eventID = ? AND organizerID = ?`,
            [eventID, organizerID]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you do not own it."
            });
        }

        res.json({
            success: true,
            message: "Event deleted successfully."
        });

    } catch (error) {
        console.error("Delete Event Error:", error);
        res.status(500).json({
            success: false,
            message: "Could not delete event. Check whether it has related guest records."
        });
    }
});
module.exports = router;