const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const app = express();
const path = require('path');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// Middleware
app.use('/assets', express.static('public'));
app.use(express.urlencoded({ extended: true })); 
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Session & cookies
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'guinovo-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // true en prod avec HTTPS
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 jours
  }
}));
app.use(compression());
app.disable('x-powered-by');

const { authMiddleware } = require('./middleware/auth');

// === ROUTES PUBLIQUES (avant authMiddleware) ===
const authRoutes = require('./routes/AuthRoutes');
app.use('/admin', authRoutes); // ← /admin/login, /admin/register

// === ROUTES PROTÉGÉES (après session + avec authMiddleware) ===
const adminRoutes = require('./routes/AdminRoutes');
app.use('/admin', authMiddleware, adminRoutes); // ← /admin/dashboard

// === AUTRES ROUTES ===
const constructionRoutes = require('./routes/PublicRoutes');
app.use('/', constructionRoutes);

// Home
app.get("/", (req, res) => {
  res.render('index', { usernom: req.cookies.usernom || null });
});



// Start server
const PORT = process.env.PORT || 2040;
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
