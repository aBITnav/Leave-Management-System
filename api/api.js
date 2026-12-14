(function () {
    'use strict';

    var crypto = require('crypto');
    var bcrypt = require('bcryptjs');
    var mongoose = require('mongoose');
    var uuid = require('uuid');
    var employeeSchema = require('../config/schema').employee;
    var managerSchema = require('../config/schema').manager;

    mongoose.Promise = require('bluebird');

    var Employee = mongoose.models.Employee || mongoose.model('Employee', employeeSchema);
    var Manager = mongoose.models.Manager || mongoose.model('Manager', managerSchema);

    var SALT_ROUNDS = 10;
    var BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$/;

    var api = {};

    function isNonEmptyString(value) {
        return typeof value === 'string' && value.trim().length > 0;
    }

    function isValidPassword(value) {
        return typeof value === 'string' && value.length > 0;
    }

    api.hashPassword = function (plainPassword) {
        if (!isValidPassword(plainPassword)) {
            return Promise.reject(new Error('Password must be a non-empty string'));
        }
        return bcrypt.hash(plainPassword, SALT_ROUNDS);
    };

    api.verifyPassword = function (plainPassword, storedPassword) {
        if (!isValidPassword(plainPassword) || typeof storedPassword !== 'string') {
            return Promise.resolve(false);
        }

        if (BCRYPT_HASH_REGEX.test(storedPassword)) {
            return bcrypt.compare(plainPassword, storedPassword);
        }

        // Backward-compatible constant-time check for legacy plaintext passwords
        var plainBuf = Buffer.from(plainPassword, 'utf8');
        var storedBuf = Buffer.from(storedPassword, 'utf8');
        if (plainBuf.length !== storedBuf.length) {
            return Promise.resolve(false);
        }
        return Promise.resolve(crypto.timingSafeEqual(plainBuf, storedBuf));
    };

    api.loadEmployee = function (email, password) {
        if (!isNonEmptyString(email)) {
            return Promise.resolve(false);
        }

        var checkPassword = arguments.length >= 2 && password !== undefined;
        if (checkPassword && !isValidPassword(password)) {
            return Promise.resolve(false);
        }

        var normalizedEmail = email.trim();

        return Employee.findOne({ emp_email: normalizedEmail }).exec().then(function (employee) {
            if (!employee) {
                return false;
            }

            if (!checkPassword) {
                return employee;
            }

            return api.verifyPassword(password, employee.password).then(function (isMatch) {
                return isMatch ? employee : false;
            });
        });
    };

    api.loadManager = function (email, password) {
        if (arguments.length === 0 || (email === undefined && password === undefined)) {
            return Manager.find().exec().then(function (managers) {
                return managers || [];
            });
        }

        if (!isNonEmptyString(email)) {
            return Promise.resolve(false);
        }

        var checkPassword = arguments.length >= 2 && password !== undefined;
        if (checkPassword && !isValidPassword(password)) {
            return Promise.resolve(false);
        }

        var normalizedEmail = email.trim();

        return Manager.findOne({ mngr_email: normalizedEmail }).exec().then(function (manager) {
            if (!manager) {
                return false;
            }

            if (!checkPassword) {
                return manager;
            }

            return api.verifyPassword(password, manager.password).then(function (isMatch) {
                return isMatch ? manager : false;
            });
        });
    };

    api.postManager = function (body) {
        if (
            !body ||
            !isNonEmptyString(body.name) ||
            !isNonEmptyString(body.email) ||
            !isValidPassword(body.password)
        ) {
            return Promise.resolve(false);
        }

        var normalizedEmail = body.email.trim();
        var normalizedName = body.name.trim();

        return this.loadManager(normalizedEmail).then(function (isManagerExists) {
            if (isManagerExists) {
                return false;
            }

            return api.hashPassword(body.password).then(function (hashedPassword) {
                var manager = new Manager({
                    mngr_name: normalizedName,
                    mngr_id: uuid.v4(),
                    mngr_email: normalizedEmail,
                    password: hashedPassword,
                    reportingEmployees: [],
                    leaveAppliedEmployees: []
                });

                return manager.save();
            });
        }).then(function (result) {
            return Boolean(result);
        });
    };

    api.postEmployee = function (body) {
        if (
            !body ||
            !isNonEmptyString(body.name) ||
            !isNonEmptyString(body.email) ||
            !isValidPassword(body.password) ||
            !isNonEmptyString(body.managerEmail)
        ) {
            return Promise.resolve(false);
        }

        var self = this;
        var normalizedEmail = body.email.trim();
        var normalizedName = body.name.trim();
        var normalizedManagerEmail = body.managerEmail.trim();

        return this.loadEmployee(normalizedEmail).then(function (isEmployeeExists) {
            if (isEmployeeExists) {
                return false;
            }

            return api.hashPassword(body.password).then(function (hashedPassword) {
                var employee = new Employee({
                    emp_name: normalizedName,
                    emp_email: normalizedEmail,
                    emp_id: uuid.v4(),
                    password: hashedPassword,
                    emp_managerEmail: normalizedManagerEmail,
                    emp_leaves: []
                });

                return employee.save();
            });
        }).then(function (result) {
            if (result) {
                return self.updateManagerReporters(result);
            }
            return false;
        });
    };

    api.updateManagerReporters = function (employee) {
        if (!employee || !isNonEmptyString(employee.emp_managerEmail)) {
            return Promise.resolve(false);
        }

        var managerEmailId = employee.emp_managerEmail.trim();

        return this.loadManager(managerEmailId).then(function (manager) {
            if (manager) {
                if (manager.reportingEmployees.indexOf(employee.emp_email) === -1) {
                    manager.reportingEmployees.push(employee.emp_email);
                    return manager.save();
                }
                return manager;
            }
            return false;
        }).then(function (manager) {
            return Boolean(manager);
        });
    };

    module.exports = api;
})();
