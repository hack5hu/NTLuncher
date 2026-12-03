module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^atoms/(.*)$': '<rootDir>/src/Components/atoms/$1',
    '^molecule/(.*)$': '<rootDir>/src/Components/molecules/$1',
    '^organism/(.*)$': '<rootDir>/src/Components/organisms/$1',
    '^templates/(.*)$': '<rootDir>/src/Components/templates/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?react-native|@react-native|react-native-reanimated|react-native-worklets)/',
  ],
};
