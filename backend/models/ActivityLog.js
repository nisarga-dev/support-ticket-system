const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: [
        'TICKET_CREATED',
        'TICKET_UPDATED',
        'STATUS_CHANGED',
        'COMMENT_ADDED',
        'TICKET_RESOLVED',
      ],
      required: true,
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);