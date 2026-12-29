// Same Angular/Jasmine suite. Allow a busy Windows host to finish loading the browser bundle.
module.exports = config => config.set({
  basePath: '..',
  frameworks: ['jasmine'],
  plugins: [require('karma-jasmine'), require('karma-chrome-launcher')],
  reporters: ['progress'],
  browsers: ['ChromeHeadless'],
  captureTimeout: 180000,
  pingTimeout: 120000,
  browserSocketTimeout: 120000,
  browserDisconnectTimeout: 60000,
  browserNoActivityTimeout: 180000
});
