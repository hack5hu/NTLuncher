module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: [
          '.ios.js',
          '.android.js',
          '.js',
          '.jsx',
          '.ts',
          '.tsx',
          '.json',
        ],
        alias: {
          '@': './src',
          atoms: './src/Components/atoms',
          molecule: './src/Components/molecules',
          organism: './src/Components/organisms',
          templates: './src/Components/templates',
        },
      },
    ],
    'react-native-reanimated/plugin',
  ],
};
