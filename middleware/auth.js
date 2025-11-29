
const authMiddleware = (req, res, next) => {
    console.log('Session user:', req.session.user);
    console.log('Cookies:', req.cookies);
    if (req.session && req.session.user) {
        res.locals.user = req.session.user;
        res.locals.usernom = req.cookies.usernom || `${req.session.user.prenom} ${req.session.user.nom}`;
        next();
    } else {
        res.redirect('/admin/login');
    }
};

module.exports = { authMiddleware };