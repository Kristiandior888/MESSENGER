// js/grpc/grpc-service.js
import client from './grpc-client.js';
import { state as appState } from '../app.js';

class GrpcService {
    constructor({
        client: grpcClient = client,
        state = appState,
        Metadata: MetadataClass = globalThis.window?.grpc?.Metadata || (grpcClient && grpcClient.Metadata),
        storage = globalThis.localStorage
    } = {}) {
        this.client = grpcClient;
        this.state = state;
        this.Metadata = MetadataClass;
        this.storage = storage;
    }

    // Метод для обновления адреса сервера
    async updateServerAddress(ipAddress) {
        if (this.client.updateAddress) {
            this.client.updateAddress(ipAddress);
            console.log('✅ Адрес сервера обновлен в сервисе:', ipAddress);
            
            // Сохраняем в localStorage
            if (this.storage) {
                this.storage.setItem('serverIp', ipAddress);
            }
            
            return true;
        }
        return false;
    }

    #call(method, request, skipAuth = false) {
        return new Promise((resolve, reject) => {
            const metadata = new this.Metadata();
            if (!skipAuth && this.state.token) {
                metadata.add('authorization', `Bearer ${this.state.token}`);
            }

            if (typeof this.client[method] !== 'function') {
                console.error(`❌ Метод ${method} не существует в клиенте`);
                reject(new Error(`Метод ${method} не реализован на сервере`));
                return;
            }

            this.client[method](request, metadata, (error, response) => {
                if (error) {
                    console.error(`❌ Ошибка ${method}:`, error);
                    
                    let errorMessage = 'Ошибка соединения с сервером';
                    if (error.code === 14) errorMessage = 'Сервер недоступен. Проверьте IP адрес';
                    else if (error.code === 5) errorMessage = 'Пользователь не найден';
                    else if (error.code === 16) errorMessage = 'Не авторизован';
                    else if (error.message) errorMessage = error.message;
                    
                    reject(new Error(errorMessage));
                } else {
                    resolve(response);
                }
            });
        });
    }

    // Email authentication
    async requestEmailCode(email) {
        return this.#call('RequestEmailCode', { email }, true);
    }

    async verifyEmailCode(email, code) {
        return this.#call('VerifyEmailCode', { email, code }, true);
    }

    // Chats
    async getChats() {
        return this.#call('GetChats', {});
    }

    async createChat(type, name, participantIds) {
        const request = {
            type: type,
            name: name || '',
            participant_ids: participantIds || []
        };
        console.log('CreateChat запрос:', request);
        return this.#call('CreateChat', request);
    }

    // Messages
    async getMessages(chatId, limit = 50, cursor = '') {
        return this.#call('GetMessages', {
            chatid: chatId,
            limit: limit,
            cursor: cursor
        });
    }

    async sendMessage(chatId, text, type = 'TEXT', fileIds = []) {
        if (!this.state.currentUser) {
            throw new Error('Пользователь не авторизован');
        }

        const fileId = fileIds.length > 0 ? fileIds[0] : '';

        return this.#call('SendMessage', {
            chatid: chatId,
            type,
            text,
            file_id: fileId
        });
    }
    // Users
    async getUser(userId) {
        return this.#call('GetUser', { id: userId });
    }

    async getUsers(search = '') {
        return this.#call('GetUsers', { search: search });
    }

    /**
     * Загрузка файла на сервер
     */
    uploadFile(file) {
        return new Promise((resolve, reject) => {
            const metadata = new this.Metadata();
            if (this.state.token) {
                metadata.add('authorization', `Bearer ${this.state.token}`);
            }

            if (typeof this.client.UploadFile !== 'function') {
                const fakeId = `local_${Date.now()}_${file.name}`;
                resolve(fakeId);
                return;
            }

            const call = this.client.UploadFile(metadata, (error, response) => {
                if (error) {
                    console.error('❌ Ошибка загрузки файла:', error);
                    reject(new Error('Не удалось загрузить файл на сервер'));
                } else {
                    console.log('✅ Файл загружен, file_id:', response.file_id);
                    resolve(response.file_id);
                }
            });

            call.write({
                metadata: {
                    file_name: file.name,
                    content_type: file.type || 'application/octet-stream',
                }
            });

            const CHUNK_SIZE = 64 * 1024;
            const reader = new FileReader();
            let offset = 0;

            const readNextChunk = () => {
                if (offset >= file.size) {
                    call.end();
                    return;
                }

                const slice = file.slice(offset, offset + CHUNK_SIZE);
                reader.readAsArrayBuffer(slice);
            };

            reader.onload = (e) => {
                const chunk = new Uint8Array(e.target.result);
                call.write({ chunk });
                offset += chunk.byteLength;
                readNextChunk();
            };

            reader.onerror = (e) => {
                console.error('❌ Ошибка чтения файла:', e);
                call.cancel();
                reject(new Error('Ошибка чтения файла'));
            };

            readNextChunk();
        });
    }

    async uploadFiles(files) {
        const fileIds = [];
        for (const file of files) {
            const fileId = await this.uploadFile(file);
            fileIds.push(fileId);
        }
        return fileIds;
    }

}

const grpcService = new GrpcService();

console.log('🔍 Доступные методы gRPC клиента:', 
    Object.keys(grpcService.client || {})
        .filter(key => typeof grpcService.client[key] === 'function')
);

export { GrpcService, grpcService };
export default grpcService;