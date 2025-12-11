const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    review: {
      type: String,
      required: [true, 'Un commentaire ne peut pas être vide'],
      trim: true,
      maxlength: [500, 'Un commentaire ne peut pas dépasser 500 caractères'],
      minlength: [10, 'Un commentaire doit avoir au moins 10 caractères']
    },
    rating: {
      type: Number,
      required: [true, 'Une note est requise'],
      min: [1, 'La note minimale est de 1'],
      max: [5, 'La note maximale est de 5']
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    event: {
      type: mongoose.Schema.ObjectId,
      ref: 'Event',
      required: [true, 'Un commentaire doit appartenir à un événement']
    },
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: [true, 'Un commentaire doit appartenir à un utilisateur']
    }
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Empêcher les doublons (un utilisateur ne peut commenter qu'une seule fois par événement)
reviewSchema.index({ event: 1, user: 1 }, { unique: true });

// Populate automatiquement les informations de l'utilisateur
reviewSchema.pre(/^find/, function(next) {
  this.populate({
    path: 'user',
    select: 'name photo'
  });
  next();
});

// Mettre à jour la note moyenne de l'événement après chaque enregistrement
reviewSchema.post('save', async function() {
  // this pointe vers le document review actuel
  await this.constructor.calcAverageRatings(this.event);
});

// Mettre à jour la note moyenne de l'événement après chaque suppression
reviewSchema.post(/^findOneAnd/, async function(doc) {
  if (doc) {
    await doc.constructor.calcAverageRatings(doc.event);
  }
});

// Méthode statique pour calculer la note moyenne
reviewSchema.statics.calcAverageRatings = async function(eventId) {
  const stats = await this.aggregate([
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
    await mongoose.model('Event').findByIdAndUpdate(eventId, {
      ratingsQuantity: stats[0].nRating,
      ratingsAverage: stats[0].avgRating
    });
  } else {
    await mongoose.model('Event').findByIdAndUpdate(eventId, {
      ratingsQuantity: 0,
      ratingsAverage: 4.5
    });
  }
};

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
