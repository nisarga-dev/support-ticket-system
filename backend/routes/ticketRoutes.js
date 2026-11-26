const express = require('express');
const { body, param, query } = require('express-validator');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  addComment,
  getRecentActivity,
} = require('../controllers/ticketController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/activity/recent', getRecentActivity);

router.get(
  '/',
  [
    query('status')
      .optional()
      .isIn(['open', 'in_progress', 'resolved', 'closed'])
      .withMessage('Invalid status filter'),
    query('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Invalid priority filter'),
  ],
  getTickets
);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('category').optional().trim().notEmpty(),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Invalid priority'),
  ],
  createTicket
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid ticket ID')],
  getTicketById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid ticket ID'),
    body('title').optional().trim().notEmpty(),
    body('description').optional().trim().notEmpty(),
    body('category').optional().trim().notEmpty(),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high', 'urgent'])
      .withMessage('Invalid priority'),
    body('status')
      .optional()
      .isIn(['open', 'in_progress', 'resolved', 'closed'])
      .withMessage('Invalid status'),
  ],
  updateTicket
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid ticket ID')],
  deleteTicket
);

router.post(
  '/:id/comments',
  [
    param('id').isMongoId().withMessage('Invalid ticket ID'),
    body('message').trim().notEmpty().withMessage('Comment message is required'),
  ],
  addComment
);

module.exports = router;