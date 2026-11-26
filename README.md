# Support Ticket Management System

Full-stack Support Ticket Management System built with Node.js, Express.js, MongoDB (Mongoose), and React.js (Vite) featuring JWT authentication, Role-Based Access Control (user vs admin), ticket CRUD and filtering, threaded comments, and an event-driven activity and notification log.

## Implementation Decisions
- MongoDB + Mongoose for flexible ticket, comment, and event log schemas with compound indexes.
- JWT + role middleware to protect endpoints and enforce user vs admin permissions.
- Node EventEmitter to decouple activity and notification logging (TICKET_CREATED, TICKET_UPDATED, STATUS_CHANGED, COMMENT_ADDED, TICKET_RESOLVED) from route handlers.

## Database Design
- User: name, unique email, hashed password, role (user or admin).
- Ticket: title, description, category, priority (low, medium, high, urgent), status (open, in_progress, resolved, closed), createdBy, assignedTo.
- Comment: ticket, author, message.
- ActivityLog: eventType, ticket, actor, recipient, summary, details.

## Local Setup
1. Backend: cd backend -> npm install -> configure .env -> npm run dev
2. Frontend: cd frontend -> npm install -> npm run dev -> open http://localhost:5173

## Live Deployment
- **Frontend Application (Vercel):** https://support-ticket-system-plum.vercel.app
- **Backend API (Render):** https://support-ticket-api-vhnm.onrender.com/api
