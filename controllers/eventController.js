const Event = require('../models/Event');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const APIFeatures = require('../utils/apiFeatures');

// Fonction pour créer un filtre pour les requêtes géospatiales
const createFilterObj = (req) => {
  const filter = {};
  
  // Filtrage par catégorie
  if (req.query.category) {
    filter.category = req.query.category;
  }
  
  // Filtrage par utilisateur
  if (req.query.user) {
    filter.user = req.query.user;
  }
  
  // Filtrage par statut
  if (req.query.status) {
    filter.status = req.query.status;
  }
  
  // Filtrage par date
  if (req.query.startDate && req.query.endDate) {
    filter.startDate = {
      $gte: new Date(req.query.startDate),
      $lte: new Date(req.query.endDate)
    };
  }
  
  // Filtrage par localisation (proximité)
  if (req.query.longitude && req.query.latitude && req.query.distance) {
    const distance = req.query.distance * 1000; // Conversion en mètres
    filter.location = {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [
            parseFloat(req.query.longitude),
            parseFloat(req.query.latitude)
          ]
        },
        $maxDistance: distance,
        $minDistance: 0
      }
    };
  }
  
  return filter;
};

// Récupérer tous les événements
exports.getAllEvents = catchAsync(async (req, res, next) => {
  const filter = createFilterObj(req);
  
  // Exécuter la requête
  const features = new APIFeatures(Event.find(filter), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();
  
  const events = await features.query.populate('user', 'name photo');
  
  // Envoyer la réponse
  res.status(200).json({
    status: 'success',
    results: events.length,
    data: {
      events
    }
  });
});

// Créer un nouvel événement
exports.createEvent = catchAsync(async (req, res, next) => {
  // Ajouter l'utilisateur connecté comme créateur de l'événement
  req.body.user = req.user.id;
  
  // Vérifier si une image a été téléchargée
  if (req.file) {
    req.body.image = req.file.filename;
  }
  
  const newEvent = await Event.create(req.body);
  
  res.status(201).json({
    status: 'success',
    data: {
      event: newEvent
    }
  });
});

// Récupérer un événement spécifique
exports.getEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findById(req.params.id)
    .populate('user', 'name photo')
    .populate('participants', 'name photo');
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      event
    }
  });
});

// Mettre à jour un événement
exports.updateEvent = catchAsync(async (req, res, next) => {
  // 1) Vérifier si l'événement existe et appartient à l'utilisateur
  const event = await Event.findById(req.params.id);
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  // 2) Vérifier si l'utilisateur est le créateur de l'événement ou un administrateur
  if (event.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new AppError('Vous n\'êtes pas autorisé à modifier cet événement', 403)
    );
  }
  
  // 3) Mettre à jour l'événement
  const updatedEvent = await Event.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  
  res.status(200).json({
    status: 'success',
    data: {
      event: updatedEvent
    }
  });
});

// Supprimer un événement
exports.deleteEvent = catchAsync(async (req, res, next) => {
  // 1) Vérifier si l'événement existe et appartient à l'utilisateur
  const event = await Event.findById(req.params.id);
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  // 2) Vérifier si l'utilisateur est le créateur de l'événement ou un administrateur
  if (event.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(
      new AppError('Vous n\'êtes pas autorisé à supprimer cet événement', 403)
    );
  }
  
  // 3) Supprimer l'événement
  await Event.findByIdAndDelete(req.params.id);
  
  res.status(204).json({
    status: 'success',
    data: null
  });
});

// Rejoindre un événement
exports.joinEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findById(req.params.id);
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  // Vérifier si l'utilisateur a déjà rejoint l'événement
  if (event.participants.includes(req.user.id)) {
    return next(new AppError('Vous avez déjà rejoint cet événement', 400));
  }
  
  // Vérifier s'il reste de la place
  if (event.maxParticipants && event.participants.length >= event.maxParticipants) {
    return next(new AppError('Désolé, cet événement est complet', 400));
  }
  
  // Ajouter l'utilisateur aux participants
  event.participants.push(req.user.id);
  await event.save();
  
  res.status(200).json({
    status: 'success',
    message: 'Vous avez rejoint cet événement avec succès',
    data: {
      event
    }
  });
});

// Quitter un événement
exports.leaveEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findById(req.params.id);
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  // Vérifier si l'utilisateur a rejoint l'événement
  if (!event.participants.includes(req.user.id)) {
    return next(new AppError('Vous n\'avez pas rejoint cet événement', 400));
  }
  
  // Retirer l'utilisateur des participants
  event.participants = event.participants.filter(
    participantId => participantId.toString() !== req.user.id
  );
  
  await event.save();
  
  res.status(200).json({
    status: 'success',
    message: 'Vous avez quitté cet événement avec succès',
    data: {
      event
    }
  });
});

// Obtenir les événements à proximité
exports.getEventsWithin = catchAsync(async (req, res, next) => {
  const { distance, latlng, unit } = req.params;
  const [lat, lng] = latlng.split(',');
  const radius = unit === 'mi' ? distance / 3963.2 : distance / 6378.1;
  
  if (!lat || !lng) {
    next(
      new AppError(
        'Veuillez fournir la latitude et la longitude au format lat,lng.',
        400
      )
    );
  }
  
  const events = await Event.find({
    location: {
      $geoWithin: { $centerSphere: [[lng, lat], radius] }
    }
  });
  
  res.status(200).json({
    status: 'success',
    results: events.length,
    data: {
      data: events
    }
  });
});

// Obtenir les distances des événements par rapport à un point
exports.getDistances = catchAsync(async (req, res, next) => {
  const { latlng, unit } = req.params;
  const [lat, lng] = latlng.split(',');
  
  const multiplier = unit === 'mi' ? 0.000621371 : 0.001;
  
  if (!lat || !lng) {
    next(
      new AppError(
        'Veuillez fournir la latitude et la longitude au format lat,lng.',
        400
      )
    );
  }
  
  const distances = await Event.aggregate([
    {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [lng * 1, lat * 1]
        },
        distanceField: 'distance',
        distanceMultiplier: multiplier
      }
    },
    {
      $project: {
        distance: 1,
        name: 1
      }
    }
  ]);
  
  res.status(200).json({
    status: 'success',
    data: {
      data: distances
    }
  });
});

// S'inscrire à un événement
exports.registerForEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findById(req.params.id);
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  // Vérifier si l'utilisateur est déjà inscrit
  if (event.participants.includes(req.user.id)) {
    return next(new AppError('Vous êtes déjà inscrit à cet événement', 400));
  }
  
  // Vérifier s'il reste de la place
  if (event.maxParticipants && event.participants.length >= event.maxParticipants) {
    return next(new AppError('Désolé, cet événement est complet', 400));
  }
  
  // Ajouter l'utilisateur aux participants
  event.participants.push(req.user.id);
  await event.save();
  
  res.status(200).json({
    status: 'success',
    message: 'Inscription à l\'événement réussie',
    data: {
      event
    }
  });
});

// Se désinscrire d'un événement
exports.unregisterFromEvent = catchAsync(async (req, res, next) => {
  const event = await Event.findById(req.params.id);
  
  if (!event) {
    return next(new AppError('Aucun événement trouvé avec cet ID', 404));
  }
  
  // Vérifier si l'utilisateur est inscrit
  if (!event.participants.includes(req.user.id)) {
    return next(new AppError('Vous n\'êtes pas inscrit à cet événement', 400));
  }
  
  // Retirer l'utilisateur des participants
  event.participants = event.participants.filter(
    participantId => participantId.toString() !== req.user.id
  );
  
  await event.save();
  
  res.status(200).json({
    status: 'success',
    message: 'Désinscription de l\'événement réussie',
    data: {
      event
    }
  });
});

// Obtenir le plan mensuel (statistiques)
exports.getMonthlyPlan = catchAsync(async (req, res, next) => {
  const year = req.params.year * 1; // 2023

  const plan = await Event.aggregate([
    {
      $unwind: '$startDate'
    },
    {
      $match: {
        startDate: {
          $gte: new Date(`${year}-01-01T00:00:00.000Z`),
          $lte: new Date(`${year}-12-31T23:59:59.999Z`)
        }
      }
    },
    {
      $group: {
        _id: { $month: '$startDate' },
        numEvents: { $sum: 1 },
        events: { $push: { name: '$name', date: '$startDate' } }
      }
    },
    {
      $addFields: { month: '$_id' }
    },
    {
      $project: {
        _id: 0
      }
    },
    {
      $sort: { numEvents: -1 }
    }
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      plan
    }
  });
});
