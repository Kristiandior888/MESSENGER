import { desktopClientCompositionRoot } from './js/application/DesktopClientCompositionRoot.js';

console.log('renderer.js загрузился!');

const application = desktopClientCompositionRoot.createApplication();
application.start();
