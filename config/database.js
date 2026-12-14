(function () {
    'use strict';

    require('dotenv').config();

    var dbObj = {};
    dbObj.url = process.env.MONGODB_URI || 'mongodb://localhost:27017/leavemanagementsystem';

    module.exports = dbObj;
})();
