import { createRouter, createWebHistory } from 'vue-router';
import ClientesView from '../views/ClientsView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'clientes', component: ClientesView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

export default router;