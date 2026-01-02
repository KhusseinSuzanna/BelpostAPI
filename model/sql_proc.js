const sql = require('mssql');
const db = require('./db');
const dateFormat = require('dateformat');

exports.get_object = function (procName) {
    return new Promise(function (resolve, reject) {
        if (db.pool.connected === false) {
            db.reconnect();
        }
        const sqlQuery = new sql.Request(db.pool);
        sqlQuery
            .execute(procName, (err, result) => {
                if (err != null) {
                    console.log(err.message);
                    reject(err);
                } else {
                    resolve(result.recordsets[0]);
                }
            });
    });
};

function dateToSQLStr (date) {
    return dateFormat(date, 'yyyymmdd HH:MM:ss');
}

function GetValue (value) {
    return (value !== undefined) ? value : null;
}

exports.save_belpost_data = function (trackNumber, data) {
    return new Promise(function (resolve, reject) {
        try {
            if (db.pool.connected === false) {
                if (db.pool.connecting === false) {
                    db.reconnect();
                    throw new Error('save_belpost_data. Connection is closed. Start reconnect');
                } else {
                    throw new Error('save_belpost_data. Connection is closed. Reconnecting');
                }
            }

            let dateSent = GetValue(data.dateSent);
            if (dateSent !== null) {
                dateSent = dateToSQLStr(dateSent);
            }
            let dateReceived = GetValue(data.dateReceived);
            if (dateReceived !== null) {
                dateReceived = dateToSQLStr(dateReceived);
            }

            const sqlQuery = new sql.Request(db.pool);
            sqlQuery
                .input('TrackNumber', sql.NVarChar(50), trackNumber)
                .input('DateSent', sql.NVarChar(100), dateSent)
                .input('DateReceived', sql.NVarChar(100), dateReceived)
                .execute('sp_belpost_SaveData', (error, result) => {
                    if (error != null) {
                        reject(error);
                    } else {
                        resolve(null);
                    }
                });
        } catch (error) {
            reject(error);
        }
    });
};
