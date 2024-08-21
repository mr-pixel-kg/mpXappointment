import { createApp } from 'vue'
import App from './App.vue'

<<<<<<< Updated upstream
createApp(App).mount('#app')
=======
// FormKit imports
import { plugin as formKitPlugin, defaultConfig } from '@formkit/vue';
import { createMultiStepPlugin } from '@formkit/addons';
import '@formkit/themes/genesis';
import '@formkit/addons/css/multistep';
import RequestAppointmentView from "@/Views/RequestAppointmentView.vue";
import workerService from "@/services/workersService";

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/:worker',
            component: RequestAppointmentView,
            beforeEnter: async (to, from, next) => {
                const worker = to.params.worker;
                console.log(worker);

                const workers = await workerService.getWorkersNames();
                console.log(workers);

                if (workers.replace(/ /g,"-").includes(worker)) {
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
>>>>>>> Stashed changes
