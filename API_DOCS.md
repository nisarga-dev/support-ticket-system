# API Documentation - Support Ticket Management System

Base URL: http://localhost:5000/api
Auth Header: Authorization: Bearer <token>

## Auth (/api/auth)
- POST /api/auth/register — Register user (name, email, password)
- POST /api/auth/login — Login and get JWT token
- GET /api/auth/me — Get current user profile

## Tickets, Comments & Activity (/api/tickets)
- POST /api/tickets — Create ticket (emits TICKET_CREATED)
- GET /api/tickets — List tickets (own for user, all for admin; supports ?status= and ?priority=)
- GET /api/tickets/:id — Get ticket details, comments, and activity logs
- PATCH /api/tickets/:id — Update ticket/priority or admin status (emits TICKET_UPDATED, STATUS_CHANGED, TICKET_RESOLVED)
- DELETE /api/tickets/:id — Delete ticket
- POST /api/tickets/:id/comments — Add comment (emits COMMENT_ADDED)
- GET /api/tickets/activity/recent — Fetch recent activity and notification logs
