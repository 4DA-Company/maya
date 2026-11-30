module.exports = {
    port: 6570,
    home: 'public',

    peers: {
        factoruster: 'factoruster.compute.maya.4da'
    },

    network: {
            host: 'ws://localhost:5001',//data.domain,
            credential: {
                accesskey: 'SAMUEL',//data.accessKey,
                password: '000111',//data.password,
                address: 'samuel.aladino.maya.4da',//data.address,
                context: {}
            }
    }
}