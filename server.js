const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
console.log('MongoDB URI:', process.env.MONGODB_URI); // Pour le débogage
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');

// Importation des routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const eventRoutes = require('./routes/eventRoutes');

// Initialisation de l'application Express
const app = express();

// 1) MIDDLEWARES GLOBAUX

// Sécurité des en-têtes HTTP
app.use(helmet());

// Journalisation des requêtes en développement
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Configuration du rate limiting
const limiter = require('express-rate-limit')({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limite chaque IP à 100 requêtes par fenêtre
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Trop de requêtes depuis cette adresse IP, veuillez réessayer après 15 minutes'
});
app.use('/api', limiter);

// Parse les données du corps des requêtes
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Nettoyage des données contre les attaques NoSQL injection
app.use(mongoSanitize());

// Nettoyage contre les attaques XSS
app.use(xss());

// Protection contre la pollution des paramètres HTTP
app.use(hpp({
  whitelist: [
    'duration', 'ratingsQuantity', 'ratingsAverage', 'maxGroupSize', 'difficulty', 'price'
  ]
}));

// Configuration CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  credentials: true
}));

// 2) ROUTES
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/events', eventRoutes);

// 3) GESTION DES ERREURS
app.all('*', (req, res, next) => {
  res.status(404).json({
    status: 'error',
    message: `Impossible de trouver ${req.originalUrl} sur ce serveur !`
  });
});

// Gestionnaire d'erreurs global
app.use((err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  res.status(err.statusCode).json({
    status: err.status,
    message: err.message
  });
});

// 4) DÉMARRAGE DU SERVEUR
const port = process.env.PORT || 5000;

// Connexion à MongoDB avant de démarrer le serveur
mongoose
  .connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('✅ Connecté à la base de données MongoDB');
    
    // Démarrage du serveur
    const server = app.listen(port, () => {
      console.log(`🚀 Serveur en cours d'exécution sur le port ${port}...`);
      console.log(`🌍 Mode: ${process.env.NODE_ENV}`);
    });

    // Gestion des erreurs non capturées
    process.on('unhandledRejection', err => {
      console.error('ERREUR NON GÉRÉE ! 💥 Arrêt...');
      console.error(err.name, err.message);
      server.close(() => {
        process.exit(1);
      });
    });
  })
  .catch(err => {
    console.error('Échec de la connexion à MongoDB :', err);
    process.exit(1);
  });

module.exports = app;
