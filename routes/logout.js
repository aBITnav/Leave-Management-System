var express = require('express');
var router = express.Router();

/* GET logout and clear session. */
router.get('/', function (req, res, next) {
    if (req.session) {
        req.session.destroy(function (err) {
            if (err) {
                console.error('Error destroying session:', err);
            }
            res.redirect('/');
        });
        return;
    }
    res.redirect('/');
});

module.exports = router;
