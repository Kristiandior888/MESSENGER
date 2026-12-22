import { state } from '../../app.js';
import { MessageStreamManager } from '../../grpc/message-stream-manager.js';

class GrpcServiceProvider {
    constructor({
        loadService = () => import('../../grpc/grpc-service.js'),
        onServerAddressUpdated = async () => {}
    } = {}) {
        this.loadService = loadService;
        this.onServerAddressUpdated = onServerAddressUpdated;
        this.service = null;
    }

    async getService() {
        if (!this.service) {
            const serviceModule = await this.loadService();
            this.service = serviceModule.default || serviceModule;
        }
        return { service: this.service };
    }

    async updateServerAddress(ipAddress) {
        const { service } = await this.getService();
        const updated = await service.updateServerAddress(ipAddress);
        if (updated) {
            await this.onServerAddressUpdated();
        }
        return updated;
    }
}

let messageStreamManager;

const grpcServiceProvider = new GrpcServiceProvider({
    onServerAddressUpdated: () => messageStreamManager.restart()
});

messageStreamManager = new MessageStreamManager({
    state,
    getClient: async () => {
        const { service } = await grpcServiceProvider.getService();
        return service.client;
    }
});

export { GrpcServiceProvider, grpcServiceProvider, messageStreamManager };
