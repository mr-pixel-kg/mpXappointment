const { defineConfig } = require('@vue/cli-service');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    host: '0.0.0.0',
    port: 8080,
    hot: true,
    client: {
      webSocketURL: 'auto://0.0.0.0:0/ws'
    },
    watchFiles: {
      options: {
        usePolling: true,
        poll: 1000
      }
    }
  }
});
