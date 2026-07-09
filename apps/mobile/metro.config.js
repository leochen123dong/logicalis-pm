// Expo Metro configuration with monorepo support.
// pnpm workspace + transpile all @logicalis/* packages so that source
// files in shared packages can be resolved by Metro during dev.

const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Find the project and workspace roots.
const projectRoot = __dirname;
// Monorepo root: apps/mobile -> ../../
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1. Force Metro to resolve (do not follow) the `main` field of every
//    workspace package. We want Metro to bundle the source directly.
config.resolver.disableHierarchicalLookup = true;
// 2. Watch the entire monorepo so changes to shared packages trigger
//    reloads.
config.watchFolders = [workspaceRoot];
// 3. Ensure Metro can resolve modules from the workspace root (node_modules hoist).
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];
// 4. Transpile shared TS sources from the workspace without a build step.
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  '@logicalis/shared-types': path.resolve(workspaceRoot, 'packages/shared-types'),
  '@logicalis/ui': path.resolve(workspaceRoot, 'packages/ui'),
};
config.resolver.platforms = ['ios', 'android', 'native', 'web'];
// 5. Force Metro to use a single, stable cache directory.
config.cacheStores = [];

module.exports = config;
