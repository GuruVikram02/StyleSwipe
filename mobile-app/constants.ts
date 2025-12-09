import Constants from 'expo-constants';

const getBackendUrl = () => {
    // If running in a browser, localhost works
    if (typeof window !== 'undefined') {
        return 'http://127.0.0.1:5000';
    }

    // specific IP for Android Emulator
    // return 'http://10.0.2.2:5000'; 

    // Dynamic IP from Expo (for physical devices)
    const debuggerHost = Constants.expoConfig?.hostUri;
    if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:5000`;
    }

    // Value for iOS Simulator
    return 'http://127.0.0.1:5000';
}

export const API_BASE_URL = getBackendUrl();
