import { chatListController, groupCreationController, groupInfoController, chatContextMenuController, groupActionsController } from '../handlers/groups/index.js';
import { chatListService } from '../handlers/chat/chat-list.js';
import { userDirectoryService } from '../handlers/chat/chat-users.js';
import { userListController } from '../handlers/chat/chat-users-list.js';
import { chatUIController } from '../handlers/chat/chat-ui.js';
import { messageStreamController } from '../handlers/chat/chat-messages.js';
import { chatSessionService } from '../handlers/chat/chat-session.js';
import { searchNavigationController } from '../utils/search/search-navigation.js';

class ChatCompositionRoot {
    constructor() {
        this.isConfigured = false;
    }

    configure() {
        if (this.isConfigured) return;

        chatListController.setDependencies({
            createChatItemElement: chat => chatUIController.createChatItemElement(chat),
            createUserListItem: user => userListController.createUserListItem(user),
            getAllUsersFromCache: () => userDirectoryService.getAllUsersFromCache(),
            loadMessagesFromServer: chatId => messageStreamController.loadMessagesFromServer(chatId),
            chatContextMenuController
        });

        chatListService.setChatListController(chatListController);
        messageStreamController.setChatListController(chatListController);
        userDirectoryService.setControllers({ chatListController, chatUIController });
        chatSessionService.setControllers({ chatUIController, messageStreamController });
        chatUIController.setMessageStreamController(messageStreamController);
        userListController.setMessageStreamController(messageStreamController);
        groupCreationController.setChatUIController(chatUIController);
        groupActionsController.setDependencies({
            messageStreamController,
            chatListController,
            chatUIController
        });
        chatContextMenuController.setChatListController(chatListController);
        groupInfoController.setChatListController(chatListController);
        searchNavigationController.setMessageStreamController(messageStreamController);

        this.isConfigured = true;
    }
}

const chatCompositionRoot = new ChatCompositionRoot();

export { ChatCompositionRoot, chatCompositionRoot };
