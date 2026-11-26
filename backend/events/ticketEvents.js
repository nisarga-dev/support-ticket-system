const EventEmitter = require('events');
const ActivityLog = require('../models/ActivityLog');

const ticketEvents = new EventEmitter();

async function recordEvent(eventType, { ticketId, actorId, recipientId = null, summary, details = {} }) {
  try {
    await ActivityLog.create({
      eventType,
      ticket: ticketId,
      actor: actorId,
      recipient: recipientId,
      summary,
      details,
    });
  } catch (err) {
    console.error(`Failed to record event ${eventType}:`, err.message);
  }
}

ticketEvents.on('TICKET_CREATED', (payload) => {
  recordEvent('TICKET_CREATED', {
    ...payload,
    summary: payload.summary || `Ticket "${payload.ticketTitle || ''}" created`,
  });
});

ticketEvents.on('TICKET_UPDATED', (payload) => {
  recordEvent('TICKET_UPDATED', {
    ...payload,
    summary: payload.summary || `Ticket "${payload.ticketTitle || ''}" details updated`,
  });
});

ticketEvents.on('STATUS_CHANGED', (payload) => {
  recordEvent('STATUS_CHANGED', {
    ...payload,
    summary:
      payload.summary ||
      `Ticket status changed from ${payload.previousStatus} to ${payload.newStatus}`,
  });
});

ticketEvents.on('COMMENT_ADDED', (payload) => {
  recordEvent('COMMENT_ADDED', {
    ...payload,
    summary: payload.summary || 'New comment added to ticket',
  });
});

ticketEvents.on('TICKET_RESOLVED', (payload) => {
  recordEvent('TICKET_RESOLVED', {
    ...payload,
    summary: payload.summary || 'Ticket marked as resolved',
  });
});

module.exports = ticketEvents;