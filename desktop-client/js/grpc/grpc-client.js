const path = require('path');
const fs = require('fs');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const DEFAULT_SERVER_ADDRESS = '192.168.0.21:7212';
const PROTO_PATH = path.join(__dirname, 'Protos', 'messenger.proto');

class GrpcClientProvider {
    constructor({
        address = DEFAULT_SERVER_ADDRESS,
        storage = globalThis.localStorage,
        window = globalThis.window
    } = {}) {
        if (!fs.existsSync(PROTO_PATH)) {
            throw new Error(`gRPC proto-файл не найден: ${PROTO_PATH}`);
        }

        const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
            keepCase: true,
            longs: String,
            enums: String,
            defaults: true,
            oneofs: true
        });
        const protoDescriptor = grpc.loadPackageDefinition(packageDefinition);
        this.messenger = protoDescriptor.messenger;
        this.currentServerAddress = this.getInitialAddress(address, storage);
        this.currentClient = this.createClient(this.currentServerAddress);
        this.client = this.createClientProxy();

        if (window) {
            window.grpc = window.grpc || {};
            window.grpc.Metadata = grpc.Metadata;
        }
    }

    getInitialAddress(defaultAddress, storage) {
        let address = defaultAddress;
        if (storage) {
            const savedAddress = storage.getItem('serverIp');
            if (savedAddress) {
                address = savedAddress.includes(':') ? savedAddress : `${savedAddress}:7212`;
            }
        }
        return address;
    }

    createClient(address) {
        const credentials = grpc.credentials.createSsl(
            null,
            null,
            null,
            { rejectUnauthorized: false }
        );
        const client = new this.messenger.Messenger(address, credentials);
        console.log('gRPC клиент создан для адреса:', address);
        return client;
    }

    createClientProxy() {
        return new Proxy({}, {
            get: (_target, property) => {
                if (property === 'updateAddress') {
                    return address => this.updateAddress(address);
                }
                if (property === 'getCurrentAddress') {
                    return () => this.currentServerAddress;
                }

                const value = this.currentClient[property];
                return typeof value === 'function' ? value.bind(this.currentClient) : value;
            },
            has: (_target, property) =>
                property === 'updateAddress' ||
                property === 'getCurrentAddress' ||
                property in this.currentClient,
            ownKeys: () => Reflect.ownKeys(this.currentClient),
            getOwnPropertyDescriptor: (_target, property) => {
                const descriptor = Object.getOwnPropertyDescriptor(this.currentClient, property);
                return descriptor ? { ...descriptor, configurable: true } : undefined;
            },
            getPrototypeOf: () => Object.getPrototypeOf(this.currentClient)
        });
    }

    updateAddress(address) {
        const normalizedAddress = address.includes(':') ? address : `${address}:7212`;
        this.currentServerAddress = normalizedAddress;
        this.currentClient = this.createClient(normalizedAddress);
        console.log('✅ Адрес сервера обновлен:', normalizedAddress);
        return true;
    }
}

const grpcClientProvider = new GrpcClientProvider();
const clientProxy = grpcClientProvider.client;

export { GrpcClientProvider, grpcClientProvider };
export default clientProxy;
