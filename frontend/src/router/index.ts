import { createRouter, createWebHistory } from 'vue-router'

import Overview from '@/views/Overview.vue'
import CanopyClearanceView from '@/views/CanopyClearanceView.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    { path: '/canopy', name: 'canopy-clearance', component: CanopyClearanceView },
    { path: '/canopy/list', name: 'canopy-list', component: WorkbenchView, props: { moduleKey: 'canopy' } },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
