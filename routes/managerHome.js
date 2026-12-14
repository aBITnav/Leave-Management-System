var express = require('express');
var router = express.Router();
var api = require('../api/api');
var Promise = require('bluebird');

router.get('/', function (req, res, next) {
    var renderingObj = [];
    var managerName;
    var managerEmail = req.session && req.session.email;

    if (typeof managerEmail === 'string' && managerEmail.trim()) {
        return api.loadManager(managerEmail).then(function (manager) {
            if (!manager) {
                return null;
            }
            managerName = manager.mngr_name;
            var reportingEmployees = manager.reportingEmployees || [];
            var promiseArr = [];
            reportingEmployees.forEach(function (emp) {
                promiseArr.push(api.loadEmployee(emp));
            });
            return Promise.all(promiseArr);
        }).then(function (employeeArr) {
            if (!employeeArr) {
                return res.redirect('/');
            }

            employeeArr.forEach(function (emp) {
                if (!emp || !Array.isArray(emp.emp_leaves)) {
                    return;
                }
                emp.emp_leaves.forEach(function (leave) {
                    if (leave.status === 'pending' || leave.status === 'pending...') {
                        var obj = {};
                        obj.employeeName = emp.emp_name;
                        obj.employeeEmail = emp.emp_email;
                        obj.leaveId = leave.leaveId;
                        obj.startDate = leave.startDate;
                        obj.endDate = leave.endDate;
                        renderingObj.push(obj);
                    }
                });
            });
            return res.render('managerHome', { name: managerName, obj: renderingObj });
        }).catch(next);
    }

    return res.redirect('/');
});

router.put('/', function (req, res, next) {
    var managerEmail = req.session && req.session.email;
    if (typeof managerEmail !== 'string' || !managerEmail.trim()) {
        return res.status(401).json('Error');
    }

    var body = req.body || {};
    var allowedActions = ['Approve', 'Reject'];
    if (
        typeof body.action !== 'string' ||
        allowedActions.indexOf(body.action) === -1 ||
        typeof body.email !== 'string' ||
        !body.email.trim() ||
        typeof body.leaveId !== 'string' ||
        !body.leaveId.trim()
    ) {
        return res.status(400).json('Error');
    }

    var employeeEmail = body.email.trim();
    var leaveId = body.leaveId.trim();
    var rejectReason = typeof body.rejectReason === 'string' ? body.rejectReason.trim() : '';

    return api.loadManager(managerEmail).then(function (manager) {
        if (!manager || !Array.isArray(manager.reportingEmployees) || manager.reportingEmployees.indexOf(employeeEmail) === -1) {
            return null;
        }

        return api.loadEmployee(employeeEmail).then(function (employee) {
            if (!employee || !Array.isArray(employee.emp_leaves)) {
                return null;
            }

            for (var i = 0; i < employee.emp_leaves.length; i++) {
                var leave = employee.emp_leaves[i];
                if (leave.leaveId === leaveId) {
                    leave.status = body.action;
                    leave.reason = body.action === 'Reject' ? rejectReason : '';
                    return employee.save();
                }
            }
            return null;
        });
    }).then(function (employee) {
        if (employee) {
            console.log('Employee leave Approved/Rejected');
            return res.json('Success');
        }
        return res.status(404).json('Error');
    }).catch(function (err) {
        console.error('Error updating leave status:', err);
        return res.status(500).json('Error');
    });
});

module.exports = router;
