# Support Ticket Management System

A full-stack Support Ticket Management System built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, and **React.js (Vite)** featuring JWT authentication, Role-Based Access Control (user vs admin), ticket lifecycle management, threaded comments, and an event-driven activity & notification log.

## Tech Stack
- **Backend:** Node.js, Express.js, Mongoose, JWT (jsonwebtoken), bcryptjs, express-validator, Node EventEmitter
- **Frontend:** React.js (Vite), Axios, React Router
- **Database:** MongoDB

## Project Structure
- backend/ - Express REST API, MongoDB models (User, Ticket, Comment, ActivityLog), JWT auth/role middleware, controllers, routes, and EventEmitter activity logger.
- frontend/ - Vite + React dashboard for login/registration, creating/editing/deleting tickets, filtering by status and priority, posting comments, and viewing activity logs.

## Database Design
- **User:** Stores name, unique email, hashed password, and role (user or admin).
- **Ticket:** Stores title, description, category, priority (low, medium, high, urgent), status (open, in_progress, resolved, closed), createdBy, and assignedTo, with compound indexes for filtering.
- **Comment:** Links ticket, author, and message for chronological ticket discussions.
- **ActivityLog:** Records eventType (TICKET_CREATED, TICKET_UPDATED, STATUS_CHANGED, COMMENT_ADDED, TICKET_RESOLVED), ticket, actor, recipient, summary, and details emitted asynchronously via Node EventEmitter.

## Local Setup
1. **Backend:**
   cd backend
   npm install
   Create a .env file with PORT=5000, MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN=7d, CLIENT_URL=http://localhost:5173
   npm run dev

2. **Frontend:**
   cd frontend
   npm install
   npm run dev
   Open http://localhost:5173

## API Endpoints
- POST /api/auth/register - Register a new user
- POST /api/auth/login - Login and receive JWT token
- GET /api/auth/me - Get current authenticated user profile
- GET /api/tickets - List tickets (own tickets for user, all tickets for admin; supports ?status= and ?priority=)
- POST /api/tickets - Create a new ticket
- GET /api/tickets/:id - Get ticket details, comments, and activity logs
- PATCH /api/tickets/:id - Update ticket fields/priority (and status for admin)
- DELETE /api/tickets/:id - Delete a ticket
- POST /api/tickets/:id/comments - Add a comment to a ticket
- GET /api/tickets/activity/recent - Retrieve recent activity & notification logs
