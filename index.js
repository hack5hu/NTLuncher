/**
 * @format
 */

import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import {installJsCrashHandler} from './src/helper/crashLogger';

installJsCrashHandler();

AppRegistry.registerComponent(appName, () => App);
