const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Un événement doit avoir un titre'],
    trim: true,
    maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères'],
    minlength: [5, 'Le titre doit avoir au moins 5 caractères']
  },
  description: {
    type: String,
    required: [true, 'Une description est requise'],
    trim: true
  },
  startDate: {
    type: Date,
    required: [true, 'Une date de début est requise']
  },
  endDate: {
    type: Date,
    required: [true, 'Une date de fin est requise'],
    validate: {
      validator: function(value) {
        return value > this.startDate;
      },
      message: 'La date de fin doit être postérieure à la date de début'
    }
  },
  location: {
    type: String,
    required: [true, 'Un lieu est requis']
  },
  address: {
    type: String,
    required: [true, 'Une adresse est requise']
  },
  city: {
    type: String,
    required: [true, 'Une ville est requise']
  },
  country: {
    type: String,
    required: [true, 'Un pays est requis']
  },
  category: {
    type: String,
    required: [true, 'Une catégorie est requise'],
    enum: {
      values: ['concert', 'conference', 'exposition', 'festival', 'sport', 'autre'],
      message: 'Catégorie non valide'
    }
  },
  organizer: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Un organisateur est requis']
  },
  price: {
    type: Number,
    required: [true, 'Un prix est requis'],
    min: [0, 'Le prix ne peut pas être négatif']
  },
  capacity: {
    type: Number,
    required: [true, 'Une capacité est requise'],
    min: [1, 'La capacité doit être supérieure à 0']
  },
  attendees: [
    {
      user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
      },
      registeredAt: {
        type: Date,
        default: Date.now()
      }
    }
  ],
  images: [String],
  isActive: {
    type: Boolean,
    default: true,
    select: false
  },
  createdAt: {
    type: Date,
    default: Date.now(),
    select: false
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index pour améliorer les performances des requêtes
eventSchema.index({ startDate: 1, isActive: 1 });
eventSchema.index({ location: 'text', title: 'text', description: 'text' });

// Middleware pour ne retourner que les événements actifs
eventSchema.pre(/^find/, function(next) {
  this.find({ isActive: { $ne: false } });
  next();
});

// Populate l'organisateur
const populateOrganizer = function(next) {
  this.populate({
    path: 'organizer',
    select: 'name email photo'
  });
  next();
};

eventSchema.pre(/^find/, populateOrganizer);

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
