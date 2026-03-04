module.exports = {
  appId: 'com.mipyip.simple-json-editor',
  productName: 'Simple JSON Editor',
  files: [
    'dist-main/**/*',
    'dist-renderer/**/*',
  ],
  extraMetadata: {
    main: 'dist-main/main/main.js',
  },
  fileAssociations: [
    {
      ext: ['json', 'jsonc', 'geojson'],
      name: 'JSON Document',
      role: 'Editor',
      icon: 'build/icon.icns',
    },
  ],
  artifactName: '${name}-${version}-${arch}.${ext}',
  mac: {
    category: 'public.app-category.developer-tools',
    target: ['dmg', 'zip'],
    darkModeSupport: true,
    hardenedRuntime: true,
    gatekeeperAssess: false,
    icon: 'build/icon.icns',
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
    notarize: true,
  },
  dmg: {
    contents: [
      { x: 130, y: 220 },
      { x: 410, y: 220, type: 'link', path: '/Applications' },
    ],
  },
  publish: {
    provider: 'github',
    owner: 'avanrossum',
    repo: 'a-simple-json-editor',
    releaseType: 'release',
  },
};
