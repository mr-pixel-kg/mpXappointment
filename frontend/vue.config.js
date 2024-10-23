const { defineConfig } = require('@vue/cli-service');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    allowedHosts: ['host.docker.internal', process.env.VUE_APP_API_URL],
    hot: true,
    watchFiles: {
      paths: ['src/**/*'],
      options: {
        usePolling: true,
        interval: 1000,
      },
    },
  },
});
