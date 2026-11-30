const config = require('./config')
const { factorizeParallel } = require('./parallel')
const { factorizeSingle } = require('./single')

class Console extends require('./system') {
    constructor(config) {
        super(config.access,false)

        this.client = config.client

        this.connect(this.host)
    }

    onGranted(data){
        console.log('granted', data)
        const {context, ws} = this.client

        const params = {
            n: 1000000000102000000002457 + Math.floor((2 * Math.random() - 1) * 1000),
            mode: 'parallel',
            loading: false,
            result: null
        }

        this.request(this.address, config.peers.factoruster, 'p', params)
        portal.send('access', {granted: true, message: {id: 'init', data: {}}})
        //factorizeParallel(params.n).then(result => portal.send('access', {granted: true, message: {id: 'result', data: result}}, context, ws)) 
    }

    onDenied(data){
            console.log('denied', data)
            const {context, ws} = this.client
            portal.send('access', {granted: false, message: this.credential }, context, ws)
    }

    onResponse(id, packet){
        const data = JSON.parse(packet.transformer.data)
        console.log(id, data)
        switch(id){
            case 's' : portal.send('result', data, this.client.context, this.client.ws); break;
            case 'p' : portal.send('result', data, this.client.context, this.client.ws); break;
        }
    }


    handleClientRequest(id, data) {
        console.log(id, data)
        switch (id) {
            case 'factorize' : this.request(this.address, config.peers.factoruster, data.mode == 'parallel'? 'p': 's', data); break;
            /**the rest of the protocol between console and peers */
        }
    }

    handleExit(data) {
        this.signoff(this.credential);
    }
}

const portal = new class extends require('./portal').NonSecure {
    constructor() {
        super(config.port, config.home);
        this.start(() => console.log('on', config.port))
    }

    onConnection(context, ws) {
        this.send('init', {}, context, ws)
    }

    onClose(context, ws){
        context.console?.handleExit()
    }

    onAction(id, data, context, ws) {
        switch (id) {
            case 'access': this.handleAccess(data, context, ws); break;
            case 'exit': this.handleExit(data, context, ws); break;
            default: this.handleRequest(id, data, context, ws); break;
        }
    }

    handleAccess(data, context, ws) {
        context.config = {
            access: {
                host: data.domain,
                credential: {
                    accesskey: data.accessKey,
                    address: data.address,
                    password: data.password,
                    context: {}
                }
            }
        }
        context.console = new Console({ ...context.config, client: { context, ws } })
    }

    handleExit(data, context, ws) {
        console.log('handle exit', data)
        context.console?.handleExit(data);
        this.send('exit', data, context, ws)
    }

    handleRequest(id, data, context, ws) {
        /*switch (id) {
            case 'factorize': this.handleFactorize(data, context, ws)
        }*/
        context.console?.handleClientRequest(id,  data )
    }

    handleFactorize(data, context, ws) {
        if (data.mode == 'parallel')
            factorizeParallel(data.n).then(result => this.send('result', result, context, ws))
        else
            this.send('result', factorizeSingle(data.n), context, ws)
    }
}