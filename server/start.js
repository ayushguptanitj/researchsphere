// Production entry point: runs the Express server that serves both the API and
// the built frontend (repo-root/dist) on a single port.
//
//   node server/start.js        (or: npm start at the repo root)
//
// Set NODE_ENV=development to get stack traces in API error responses.
process.env.NODE_ENV = process.env.NODE_ENV || "production";

await import("./server.js");
