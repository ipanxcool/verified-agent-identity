module.exports = {
  testMatch: ["**/__tests__/**/*.test.js"],
  transformIgnorePatterns: [
    "/node_modules/(?!(@noble|@iden3|@0xpolygonid|uuid)/)",
  ],
};
