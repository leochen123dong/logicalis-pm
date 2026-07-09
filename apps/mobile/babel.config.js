module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Path aliases (`@/...`) are resolved by Metro via tsconfig `paths`
    // (see `experiments.tsconfigPaths` in app.json), so we don't need
    // babel-plugin-module-resolver here.
    //
    // If you add `react-native-reanimated` (e.g. for shared-element
    // transitions in the future), its plugin MUST be the last item:
    //   plugins: ['react-native-reanimated/plugin']
  };
};
