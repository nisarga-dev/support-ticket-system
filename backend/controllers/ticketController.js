const { validationResult } = require('express-validator');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const ticketEvents = require('../events/ticketEvents');

const isOwnerOrAdmin = (ticket, user) => {
  const creatorId = ticket.createdBy?._id
    ? ticket.createdBy._id.toString()
    : ticket.createdBy.toString();
  const currentUserId = user._id ? user._id.toString() : user.id.toString();
  return user.role === 'admin' || creatorId === currentUserId;
};
// POST /api/tickets (User or Admin creates a ticket)
const createTicket = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { title, description, category, priority } = req.body;

    const ticket = await Ticket.create({
      title,
      description,
      category: category || 'General',
      priority: priority || 'medium',
      status: 'open',
      createdBy: req.user._id,
    });

    ticketEvents.emit('TICKET_CREATED', {
      ticketId: ticket._id,
      actorId: req.user._id,
      recipientId: ticket.createdBy,
      ticketTitle: ticket.title,
      summary: `Ticket "${ticket.title}" created by ${req.user.name}`,
      details: {
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Ticket created successfully',
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tickets (Admins get all tickets with optional ?status=&priority=; Users get their own tickets)
const getTickets = async (req, res, next) => {
  try {
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.createdBy = req.user._id;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.priority) {
      filter.priority = req.query.priority;
    }

    const tickets = await Ticket.find(filter)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      tickets,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tickets/:id (Get ticket details + comments + activity log)
const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role');

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    if (!isOwnerOrAdmin(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have access to this ticket.',
      });
    }

    const [comments, activities] = await Promise.all([
      Comment.find({ ticket: ticket._id })
        .populate('author', 'name email role')
        .sort({ createdAt: 1 }),
      ActivityLog.find({ ticket: ticket._id })
        .populate('actor', 'name email role')
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({
      success: true,
      ticket,
      comments,
      activities,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tickets/:id (Edit ticket details; Admins can also update status & priority)
const updateTicket = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    if (!isOwnerOrAdmin(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot update this ticket.',
      });
    }

    // Standard users cannot edit once resolved/closed, and cannot change status themselves
    if (req.user.role !== 'admin') {
      if (['resolved', 'closed'].includes(ticket.status)) {
        return res.status(400).json({
          success: false,
          message: 'Resolved or closed tickets cannot be edited by users.',
        });
      }
      if (req.body.status !== undefined) {
        return res.status(403).json({
          success: false,
          message: 'Only admins can change ticket status.',
        });
      }
    }

    const previousStatus = ticket.status;
    const previousPriority = ticket.priority;
    const updatedFields = {};

    if (req.body.title !== undefined && req.body.title !== ticket.title) {
      ticket.title = req.body.title;
      updatedFields.title = ticket.title;
    }
    if (req.body.description !== undefined && req.body.description !== ticket.description) {
      ticket.description = req.body.description;
      updatedFields.description = ticket.description;
    }
    if (req.body.category !== undefined && req.body.category !== ticket.category) {
      ticket.category = req.body.category;
      updatedFields.category = ticket.category;
    }

    // Priority can be updated by admin, or by owner while ticket is open
    if (req.body.priority !== undefined && req.body.priority !== ticket.priority) {
      if (req.user.role !== 'admin' && ticket.status !== 'open') {
        return res.status(400).json({
          success: false,
          message: 'Users can only change priority while the ticket is open.',
        });
      }
      ticket.priority = req.body.priority;
      updatedFields.priority = { from: previousPriority, to: ticket.priority };
    }

    // Status update (admin only)
    let statusChanged = false;
    if (req.body.status !== undefined && req.body.status !== ticket.status) {
      ticket.status = req.body.status;
      statusChanged = true;
      if (req.user.role === 'admin') {
        ticket.assignedTo = req.user._id;
      }
    }

    await ticket.save();

    if (Object.keys(updatedFields).length > 0) {
      ticketEvents.emit('TICKET_UPDATED', {
        ticketId: ticket._id,
        actorId: req.user._id,
        recipientId: ticket.createdBy,
        ticketTitle: ticket.title,
        summary: `Ticket "${ticket.title}" updated by ${req.user.name}`,
        details: { updatedFields },
      });
    }

    if (statusChanged) {
      ticketEvents.emit('STATUS_CHANGED', {
        ticketId: ticket._id,
        actorId: req.user._id,
        recipientId: ticket.createdBy,
        previousStatus,
        newStatus: ticket.status,
        summary: `Status changed from "${previousStatus}" to "${ticket.status}" by ${req.user.name}`,
        details: { previousStatus, newStatus: ticket.status },
      });

      if (ticket.status === 'resolved') {
        ticketEvents.emit('TICKET_RESOLVED', {
          ticketId: ticket._id,
          actorId: req.user._id,
          recipientId: ticket.createdBy,
          summary: `Ticket "${ticket.title}" was marked as resolved by ${req.user.name}`,
          details: { resolvedBy: req.user._id },
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Ticket updated successfully',
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/tickets/:id (Delete ticket if owner on open ticket, or admin)
const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    if (!isOwnerOrAdmin(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot delete this ticket.',
      });
    }

    if (req.user.role !== 'admin' && ticket.status !== 'open') {
      return res.status(400).json({
        success: false,
        message: 'Users can only delete tickets that are still open.',
      });
    }

    await Comment.deleteMany({ ticket: ticket._id });
    await ActivityLog.deleteMany({ ticket: ticket._id });
    await ticket.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Ticket deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/tickets/:id/comments (Add comment to a ticket)
const addComment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found',
      });
    }

    if (!isOwnerOrAdmin(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot comment on this ticket.',
      });
    }

    const comment = await Comment.create({
      ticket: ticket._id,
      author: req.user._id,
      message: req.body.message,
    });

    await comment.populate('author', 'name email role');

    const recipientId =
      req.user._id.toString() === ticket.createdBy.toString() ? null : ticket.createdBy;

    ticketEvents.emit('COMMENT_ADDED', {
      ticketId: ticket._id,
      actorId: req.user._id,
      recipientId,
      summary: `${req.user.name} (${req.user.role}) commented on "${ticket.title}"`,
      details: {
        commentId: comment._id,
        preview: comment.message.slice(0, 120),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tickets/activity/recent (View recent activity logs)
const getRecentActivity = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { recipient: req.user._id };
    const logs = await ActivityLog.find(query)
      .populate('ticket', 'title status priority')
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: logs.length,
      activities: logs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  addComment,
  getRecentActivity,
};