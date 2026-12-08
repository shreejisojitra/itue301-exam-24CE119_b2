const appointmentEvents = require('../events/appointmentEvents');

// reminderListener.js – listens for the 'appointment-booked' event and
// simulates sending an SMS reminder to the patient.
//
// Key exam requirements:
//   • The reminder takes 2 seconds (simulated with setTimeout).
//   • It logs [REMINDER] start and [REMINDER] done WITH timestamps.
//   • Errors inside the listener are caught and logged – they must NEVER
//     crash the server.
//   • The API sends its 201 response WITHOUT waiting for this listener.
//     Evidence: the requestLogger line for POST /appointments appears in
//     the console BEFORE [REMINDER] done.

appointmentEvents.on('appointment-booked', async (data) => {
  // data = { appointmentNo, doctorName, date, timeSlot }
  try {
    console.log(
      `[REMINDER] start  ${new Date().toISOString()} | ` +
      `Appt: ${data.appointmentNo} | Dr. ${data.doctorName} | ` +
      `${data.date} @ ${data.timeSlot}`
    );

    // Simulate a 2-second SMS dispatch (e.g. calling an external SMS API)
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[REMINDER] done   ${new Date().toISOString()} | ` +
      `SMS sent for appointment ${data.appointmentNo}`
    );
  } catch (err) {
    // Catch ALL errors so the listener never crashes the server process
    console.error('[REMINDER] ERROR:', err.message);
  }
});

// No export needed – importing this file registers the listener as a side-effect.
// server.js does: require('./listeners/reminderListener')  once at startup.
