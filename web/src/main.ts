import { createApp } from 'vue'
import App from './App.vue'
import './assets/styles/global.css'
import PrimeVue from 'primevue/config';
import 'primeicons/primeicons.css'
import Preset from './preset'

const app = createApp(App);
app.use(PrimeVue, {
    theme: {
        preset: Preset,
        options:{
            darkModeSelector: false,
            cssLayer: false

        }
    }
});


app.mount('#app')