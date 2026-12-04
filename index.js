import "react-native-gesture-handler";

import { I18nManager } from "react-native";

I18nManager.allowRTL(true);
I18nManager.forceRTL(false);

import { registerRootComponent } from "expo";

import App from "./App";

registerRootComponent(App);