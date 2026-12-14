(function () {
    'use strict';

    var api = require('../api/api');
    var handler = {};

    handler.handle = function (req, res) {
        var body = req.body || {};
        var email = body.email;
        var password = body.password;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json('Invalid username or password');
        }

        var normalizedEmail = email.trim();

        return api.loadEmployee(normalizedEmail, password).then(function (employee) {
            if (employee) {
                req.session.email = employee.emp_email;
                req.session.role = 'employee';
                return res.redirect('employeeHome');
            }

            return api.loadManager(normalizedEmail, password).then(function (manager) {
                if (manager) {
                    req.session.email = manager.mngr_email;
                    req.session.role = 'manager';
                    return res.redirect('managerHome');
                }

                return res.status(401).json('Invalid username or password');
            });
        }).catch(function (err) {
            console.error('Login error:', err);
            return res.status(500).json('Error during login');
        });
    };

    module.exports = handler;
})();
