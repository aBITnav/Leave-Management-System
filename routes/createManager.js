var express = require('express');
var router = express.Router();
var api = require('../api/api');

/* GET create manager page. */
router.get('/', function (req, res, next) {
    res.render('createManager', {});
});

router.post('/', function (req, res, next) {
    var body = req.body || {};
    if (
        typeof body.name !== 'string' ||
        typeof body.email !== 'string' ||
        typeof body.password !== 'string' ||
        !body.name.trim() ||
        !body.email.trim() ||
        !body.password
    ) {
        return res.status(400).json('Invalid manager details');
    }

    // create new manager
    return api.postManager(body).then(function (result) {
        if (result) {
            console.log('Created Manager');
            return res.redirect('/');
        }
        console.log('Failed creation of Manager');
        return res.status(409).json('Already exists... Try Again');
    }).catch(next);
});

module.exports = router;
