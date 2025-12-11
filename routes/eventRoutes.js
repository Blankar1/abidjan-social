const express = require('express');
const eventController = require('../controllers/eventController');
const authController = require('../controllers/authController');
const reviewRouter = require('./reviewRoutes');

const router = express.Router();

// Rediriger les routes de commentaires vers le routeur de commentaires
router.use('/:eventId/reviews', reviewRouter);

// Routes publiques
router
  .route('/')
  .get(eventController.getAllEvents)
  .post(
    authController.protect,
    authController.restrictTo('admin', 'organizer'),
    eventController.createEvent
  );

router
  .route('/:id')
  .get(eventController.getEvent)
  .patch(
    authController.protect,
    authController.restrictTo('admin', 'organizer'),
    eventController.updateEvent
  )
  .delete(
    authController.protect,
    authController.restrictTo('admin', 'organizer'),
    eventController.deleteEvent
  );

// Routes pour les statistiques
router.get(
  '/stats/monthly-plan/:year',
  authController.protect,
  authController.restrictTo('admin'),
  eventController.getMonthlyPlan
);

// Routes pour la géolocalisation
router.get(
  '/events-within/:distance/center/:latlng/unit/:unit',
  eventController.getEventsWithin
);

router.get(
  '/distances/:latlng/unit/:unit',
  eventController.getDistances
);

// Routes protégées pour les participants
router.post(
  '/:id/register',
  authController.protect,
  eventController.registerForEvent
);

router.delete(
  '/:id/unregister',
  authController.protect,
  eventController.unregisterFromEvent
);

module.exports = router;
