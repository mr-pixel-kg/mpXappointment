import { createApp } from 'vue';
import App from './App.vue';

// FormKit imports
import { plugin as formKitPlugin, defaultConfig } from '@formkit/vue';
import { createMultiStepPlugin } from '@formkit/addons';
import '@formkit/themes/genesis';
import '@formkit/addons/css/multistep';
import AdminView from "@/Views/AdminView.vue";
import RequestAppointmentView from "@/Views/RequestAppointmentView.vue";
import workerService from "@/services/workersService";
import { createRouter, createWebHistory } from "vue-router";
import dateTimeService from "@/services/dateTimeService";

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/:worker',
            component: RequestAppointmentView,
            beforeEnter: async (to, from, next) => {
                const worker = to.params.worker;
                const workers = await workerService.getWorkersNames();

                if (workers.includes(worker)) {
                    next();
                } else {
                    next('/');
                }
            }
        },
        {
            path: '/',
            component: () => import('@/Views/WorkerSelectorView.vue'),
        },
        {
            path: '/admin',
            component: AdminView,
            beforeEnter: async (to, from, next) => {
                try {
                    const config = await dateTimeService.getConfigs();

                    if (config.setup_mode === 'true') {
                        next();
                    } else {
                        next('/');
                    }
                } catch (error) {
                    console.error('Failed to get config:', error);
                    next('/');
                }
            }
        },
    ]
});

const app = createApp(App);

app.use(router);

app.use(formKitPlugin, defaultConfig({
    plugins: [createMultiStepPlugin()]
}));

app.mount('#app');
