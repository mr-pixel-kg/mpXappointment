import { createApp } from 'vue';
import App from './App.vue';
import { createRouter, createWebHistory } from 'vue-router';

// FormKit imports
import { plugin as formKitPlugin, defaultConfig } from '@formkit/vue';
import { createMultiStepPlugin } from '@formkit/addons';
import '@formkit/themes/genesis';
import '@formkit/addons/css/multistep';
import RequestAppointmentView from "@/Views/RequestAppointmentView.vue";



const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/:worker',
            component: RequestAppointmentView,
            beforeEnter: (to, from, next) => {
                const worker = to.params.worker;
                if (workerList.includes(worker)) {
                    next();
                } else {
                    next('/');
                }
            }
        },
        {
            path: '/',
            component: () => import('@/Views/WorkerSelectorView.vue'),
        }
    ]
});

const app = createApp(App);

app.use(router);

app.use(formKitPlugin, defaultConfig({
    plugins: [createMultiStepPlugin()]
}));

app.mount('#app');
