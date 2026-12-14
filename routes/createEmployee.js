var express = require('express');
var router = express.Router();
var api = require('../api/api');

/* GET create employee page. */
router.get('/', function (req, res, next) {
    return api.loadManager().then(function (managers) {
        // load all the managers to show in the dropdown
        var arr = [];
        if (Array.isArray(managers)) {
            managers.forEach(function (manager) {
                arr.push(manager.mngr_email);
            });
        }

        res.render('createEmployee', { obj: arr });
    }).catch(next);
});

router.post('/', function (req, res, next) {
    var body = req.body || {};
    if (
        typeof body.name !== 'string' ||
        typeof body.email !== 'string' ||
        typeof body.password !== 'string' ||
        typeof body.managerEmail !== 'string' ||
        !body.name.trim() ||
        !body.email.trim() ||
        !body.password ||
        !body.managerEmail.trim()
    ) {
        return res.status(400).json('Invalid employee details');
    }

    // create new employee
    return api.postEmployee(body).then(function (result) {
        if (result) {
            console.log('Created Employee');
            return res.redirect('/');
        }
        console.log('Failed creation of employee');
        return res.status(409).json('Already exists');
    }).catch(next);
});

module.exports = router;
