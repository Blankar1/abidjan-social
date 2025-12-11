const Review = require('../models/Review');
const Event = require('../models/Event');
const AppError = require('../utils/appError');

// Middleware pour définir les IDs d'événement et d'utilisateur
const setEventUserIds = (req, res, next) => {
  // Autoriser les IDs imbriqués
  if (!req.body.event) req.body.event = req.params.eventId;
  if (!req.body.user) req.body.user = req.user.id;
  next();
};

// Vérifier si l'utilisateur est l'auteur du commentaire ou un administrateur
const checkReviewOwnership = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return next(new AppError('Aucun commentaire trouvé avec cet ID', 404));
    }
  
    if (review.user.id !== req.user.id && req.user.role !== 'admin') {
      return next(
        new AppError(
          "Vous n'êtes pas autorisé à effectuer cette action",
          403
        )
      );
    }
    
    next();
  } catch (err) {
    next(err);
  }
};

// Obtenir tous les commentaires (avec filtrage avancé)
const getAllReviews = async (req, res, next) => {
  try {
    let filter = {};
    if (req.params.eventId) filter = { event: req.params.eventId };

    const reviews = await Review.find(filter);

    res.status(200).json({
      status: 'success',
      results: reviews.length,
      data: {
        reviews
      }
    });
  } catch (err) {
    next(err);
  }
};

// Créer un nouveau commentaire
const createReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const eventId = req.params.eventId || req.body.event;
    
    // Vérifier si l'utilisateur a déjà commenté cet événement
    const existingReview = await Review.findOne({
      user: req.user.id,
      event: eventId
    });
    
    if (existingReview) {
      return next(
        new AppError('Vous avez déjà laissé un commentaire pour cet événement', 400)
      );
    }
    
    // Vérifier si l'utilisateur a participé à l'événement
    const event = await Event.findById(eventId);
    const hasAttended = event.attendees.some(
      attendee => attendee.user.toString() === req.user.id
    );
    
    if (!hasAttended && req.user.role !== 'admin') {
      return next(
        new AppError('Seuls les participants peuvent laisser un commentaire', 403)
      );
    }
    
    const newReview = await Review.create({
      review: comment,
      rating,
      event: eventId,
      user: req.user.id
    });
    
    // Mettre à jour la note moyenne de l'événement
    await updateEventRatings(eventId);
    
    res.status(201).json({
      status: 'success',
      data: {
        review: newReview
      }
    });
  } catch (err) {
    next(err);
  }
};

// Mettre à jour un commentaire
const updateReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { rating, review: comment },
      {
        new: true,
        runValidators: true
      }
    );
    
    if (!review) {
      return next(new AppError('Aucun commentaire trouvé avec cet ID', 404));
    }
    
    // Mettre à jour la note moyenne de l'événement
    await updateEventRatings(review.event);
    
    res.status(200).json({
      status: 'success',
      data: {
        review
      }
    });
  } catch (err) {
    next(err);
  }
};

// Supprimer un commentaire
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    
    if (!review) {
      return next(new AppError('Aucun commentaire trouvé avec cet ID', 404));
    }
    
    // Mettre à jour la note moyenne de l'événement
    await updateEventRatings(review.event);
    
    res.status(204).json({
      status: 'success',
      data: null
    });
  } catch (err) {
    next(err);
  }
};

// Fonction utilitaire pour mettre à jour les notes moyennes d'un événement
const updateEventRatings = async eventId => {
  try {
    const stats = await Review.aggregate([
      {
        $match: { event: eventId }
      },
      {
        $group: {
          _id: '$event',
          nRating: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      }
    ]);
    
    if (stats.length > 0) {
      await Event.findByIdAndUpdate(eventId, {
        ratingsQuantity: stats[0].nRating,
        ratingsAverage: stats[0].avgRating
      });
    } else {
      await Event.findByIdAndUpdate(eventId, {
        ratingsQuantity: 0,
        ratingsAverage: 4.5
      });
    }
  } catch (err) {
    next(err);
  }
};

// Obtenir un commentaire spécifique
const getReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return next(new AppError('Aucun commentaire trouvé avec cet ID', 404));
    }
    
    res.status(200).json({
      status: 'success',
      data: {
        review
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllReviews,
  createReview,
  deleteReview,
  updateReview,
  setEventUserIds,
  getReview,
  checkReviewOwnership
};
