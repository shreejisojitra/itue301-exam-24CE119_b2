const EventEmitter = require('events');

// AppointmentEmitter is a custom class that extends Node.js's built-in EventEmitter.
// By extending it we can add clinic-specific methods later if needed.
class AppointmentEmitter extends EventEmitter {}

// We export a SINGLE shared instance so that every part of the app
// (routes + listeners) uses the same emitter object.
// If we created a new instance in each file they would never see each other's events.
const appointmentEvents = new AppointmentEmitter();

module.exports = appointmentEvents;
