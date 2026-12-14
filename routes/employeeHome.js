var express = require('express');
var router = express.Router();
var api = require('../api/api');
var uuid = require('uuid');

router.get('/', function (req, res, next) {
    var employeeEmail = req.session && req.session.email;
    if (typeof employeeEmail === 'string' && employeeEmail.trim()) {
        return api.loadEmployee(employeeEmail).then(function (employee) {
            if (employee) {
                return res.render('employeeHome', {
                    title: 'Leave Management System',
                    name: employee.emp_name,
                    obj: employee.emp_leaves
                });
            }
            return res.redirect('/');
        }).catch(next);
    }
    return res.redirect('/');
});

router.post('/', function (req, res, next) {
    var employeeEmail = req.session && req.session.email;
    if (typeof employeeEmail !== 'string' || !employeeEmail.trim()) {
        return res.redirect('/');
    }

    var body = req.body || {};
    if (
        typeof body.startDate !== 'string' ||
        typeof body.endDate !== 'string' ||
        !body.startDate.trim() ||
        !body.endDate.trim()
    ) {
        return res.status(400).json('Invalid leave dates');
    }

    return api.loadEmployee(employeeEmail).then(function (employee) {
        if (!employee) {
            return null;
        }
        employee.emp_leaves.push(createLeaveObject(req));
        return employee.save();
    }).then(function (employee) {
        if (!employee) {
            return res.redirect('/');
        }
        console.log('Leave applied successfully');
        return res.redirect('/employeeHome');
    }).catch(next);
});

var createLeaveObject = function (req) {
    var leaveObj = {};
    var body = req.body;
    leaveObj.leaveId = uuid.v4();
    leaveObj.startDate = body.startDate.trim();
    leaveObj.endDate = body.endDate.trim();
    leaveObj.status = 'pending';
    leaveObj.reason = '';
    return leaveObj;
};

module.exports = router;
