const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Exclude backend/ and supabase/ directories from Metro bundling.
// These contain Deno Edge Function .ts files that are deployed to Supabase,
// not bundled by Metro. Without this, Metro thinks the project uses TypeScript.
config.resolver.blockList = [
  new RegExp(path.resolve(__dirname, 'backend').replace(/\\/g, '\\\\') + '[\\\\/].*'),
  new RegExp(path.resolve(__dirname, 'supabase').replace(/\\/g, '\\\\') + '[\\\\/].*'),
];


module.exports = config;
