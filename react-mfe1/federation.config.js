import { withNativeFederation, share } from "@softarc/native-federation/config";

export default withNativeFederation({
  name: "reactMfe1",

  exposes: {
    "./HeaderElement": { file: "./src/HeaderElement.tsx" },
  },

  shared: {
    ...share({
      react: { singleton: true, strictVersion: false, requiredVersion: "^18.0.0" },
      "react-dom": { singleton: true, strictVersion: false, requiredVersion: "^18.0.0" },
      "react-dom/client": { singleton: true, strictVersion: false, requiredVersion: "^18.0.0" },
    }),
  },

  features: {
    ignoreUnusedDeps: false,
  },
});
