import { DesktopClientApplication } from './js/application/DesktopClientApplication.js';

console.log('renderer.js загрузился!');

const application = new DesktopClientApplication();
application.start();
