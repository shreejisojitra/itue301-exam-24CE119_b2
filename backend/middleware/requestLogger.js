// requestLogger – applied globally to every incoming request.
// Logs: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
//
// We use res.on('finish') because the status code is only finalised
// AFTER the response is sent. Without this, we would always log 200.

function requestLogger(req, res, next) {
  // Record the exact time the request arrived
  const start = Date.now();

  // 'finish' fires after the response has been fully sent to the client
  res.on('finish', () => {
    const duration = Date.now() - start; // milliseconds taken to respond
    console.log(
      `[${req.method}] ${req.path} ${res.statusCode} ${duration}ms`
    );
  });

  // Always call next() to pass control to the next middleware / route
  next();
}

module.exports = requestLogger;
