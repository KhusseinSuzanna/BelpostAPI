const sql = require('../model/sql_proc');
const logger = require('../../core/logger');
const config = require('config');
const request = require('request');

class Belpost {
    loadBelpost (trackNumber) {
        const belpostKey = config.get('belpostKey');
        const options = {
            url: 'https://api.belpost.by/api/v1/business/tracking?number=' + trackNumber,
            method: 'POST',
            headers: {
                'User-Agent': 'my request',
                Authorization: 'Bearer ' + belpostKey + '',
                'Content-Type': 'application/json',
                Accept: 'application/json'
            }
        };

        const callback = (_error, response, body) => 
        {
            let data;
            let err;

            if (response === undefined) {
                err = 'Response error';
            } else if (body === undefined) {
                err = 'Body error';
            };

            if (err === undefined) {
                data = JSON.parse(body);
                if (response.statusCode !== 200) {
                    err = data.error;
                    if (err === undefined) {
                        err = data.message;
                        if (err === undefined) {
                            err = 'Unknown error';
                        }
                    }
                }
            };

            if (err === undefined) {
                try {
                    data = JSON.parse(body);
                    const prepareRecord = {
                        dateSent: undefined,
                        dateReceived: undefined
                    };

                    for (let i = 0; i < data.data.steps.length; i++) {
                        const event = data.data.steps[i].event;
                        const date = data.data.steps[i].created_at;
                        if (event === 'Принято от отправителя') {
                            prepareRecord.dateSent = date;
                        };
                        if (event === 'Вручено') {
                            prepareRecord.dateReceived = date;
                        }
                    };

                    if (prepareRecord.dateSent !== undefined || prepareRecord.dateReceived !== undefined) {
                        sql.save_belpost_data(trackNumber, prepareRecord)
                            .catch(function (err) {
                                logger.log.error('save_belpost_data: ' + err.message);
                                logger.dev_log('save_belpost_data: ' + err.message);
                            });
                    }
                } catch (e) {
                    logger.dev_log(body);
                    logger.dev_log(e.message);
                }
            } else {
                logger.dev_log('error in loadBelpost: ' + err);
                logger.log.error('error in loadBelpost: ' + err);
            }
        };

        request(options, callback);
    }

    async setBelpostData () {
        const self = this;
        const data = await sql.get_object('sp_belpost_GetData');

        for (let i = 0; i < data.length; i++) {
            self.loadBelpost(data[i].TrackNumber);
        }
    }

    // Выполнение каждые 4 часа
    async updateBelpostData () {
        const self = this;
        setInterval(function () {
            self.setBelpostData();
        }, 14400000);
    }
}

const belpost = new Belpost();
belpost.setBelpostData();
belpost.updateBelpostData();

module.exports = belpost;
