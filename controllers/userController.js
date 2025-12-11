const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

// Fonction pour filtrer les champs autorisés dans les mises à jour
const filterObj = (obj, ...allowedFields) => {
  const newObj = {};
  Object.keys(obj).forEach(el => {
    if (allowedFields.includes(el)) newObj[el] = obj[el];
  });
  return newObj;
};

// Obtenir tous les utilisateurs (admin seulement)
exports.getAllUsers = catchAsync(async (req, res, next) => {
  const users = await User.find();
  
  res.status(200).json({
    status: 'success',
    results: users.length,
    data: {
      users
    }
  });
});

// Obtenir l'utilisateur actuellement connecté
exports.getMe = (req, res, next) => {
  req.params.id = req.user.id;
  next();
};

// Obtenir un utilisateur spécifique
exports.getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  
  if (!user) {
    return next(new AppError('Aucun utilisateur trouvé avec cet ID', 404));
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      user
    }
  });
});

// Mettre à jour les informations de l'utilisateur connecté
exports.updateMe = catchAsync(async (req, res, next) => {
  // 1) Créer une erreur si l'utilisateur tente de mettre à jour le mot de passe
  if (req.body.password || req.body.passwordConfirm) {
    return next(
      new AppError(
        'Cette route n\'est pas pour les mises à jour de mot de passe. Veuillez utiliser /updateMyPassword.',
        400
      )
    );
  }

  // 2) Filtrage des champs autorisés à la mise à jour
  const filteredBody = filterObj(
    req.body,
    'name',
    'email',
    'phone',
    'address',
    'city',
    'country',
    'bio',
    'interests',
    'socialMedia'
  );

  // 3) Mise à jour du document utilisateur
  const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser
    }
  });
});

// Désactiver le compte de l'utilisateur connecté
exports.deleteMe = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.user.id, { active: false });

  res.status(204).json({
    status: 'success',
    data: null
  });
});

// Supprimer un utilisateur (admin seulement)
exports.deleteUser = catchAsync(async (req, res, next) => {
  const user = await User.findByIdAndDelete(req.params.id);

  if (!user) {
    return next(new AppError('Aucun utilisateur trouvé avec cet ID', 404));
  }

  res.status(204).json({
    status: 'success',
    data: null
  });
});

// Mettre à jour un utilisateur (admin seulement)
exports.updateUser = catchAsync(async (req, res, next) => {
  // 1) Créer une erreur si l'utilisateur tente de mettre à jour le mot de passe
  if (req.body.password) {
    return next(
      new AppError(
        'Cette route n\'est pas pour les mises à jour de mot de passe. Veuillez utiliser /updateMyPassword.',
        400
      )
    );
  }

  // 2) Mise à jour du document utilisateur
  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  );

  if (!updatedUser) {
    return next(new AppError('Aucun utilisateur trouvé avec cet ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser
    }
  });
});
