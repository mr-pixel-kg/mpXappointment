import { createApp } from 'vue'
import App from './App.vue'

//console.log(process.env)

// FormKit imports
import { plugin as formKitPlugin, defaultConfig } from '@formkit/vue'
import { createMultiStepPlugin } from '@formkit/addons'
import '@formkit/themes/genesis'
import '@formkit/addons/css/multistep'

createApp(App)
    .use(formKitPlugin, defaultConfig({
        plugins: [createMultiStepPlugin()]
    }))
    .mount('#app')