const { defineConfig } = require('@vue/cli-service')
process.env.VUE_APP_API_URL = "https://mpxappointment.zion.mr-pixel.de"

module.exports = defineConfig({
  transpileDependencies: true
})
