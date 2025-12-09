const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

// const config = getDefaultConfig(__dirname);

// config.resolver.alias = {
//     ...(config.resolver.alias || {}),
//     "zustand/middleware": "zustand/middleware.cjs",
//     "zustand": "zustand/index.cjs",
// };

// module.exports = withNativeWind(config, { input: "./global.css" });

// const { getDefaultConfig } = require("expo/metro-config");
// const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Fix Zustand import.meta errors by forcing CJS entrypoints
config.resolver.alias = {
    ...(config.resolver.alias || {}),
    "zustand": "zustand/index.cjs",
    "zustand/react": "zustand/react.cjs",
    "zustand/shallow": "zustand/shallow.cjs",
    "zustand/middleware": "zustand/middleware.cjs",
    "zustand/vanilla": "zustand/vanilla.cjs",
    "use-sync-external-store/shim": "use-sync-external-store/shim/index.js",
};

config.transformer.getTransformOptions = async () => ({
    transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
    },
});

module.exports = withNativeWind(config, { input: "./global.css" });

