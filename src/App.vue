<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import NavBar from './components/navBar.vue'
import Footer from './components/Footer.vue'
import { RouterView, useRoute } from 'vue-router'
import { getCurrentAccount } from './data/accounts'
import { hasPermission, PERMISSION_KEYS } from './data/permissions'

const route = useRoute()
const canManageEvents = ref(false)

function updateEventPermissions() {
  canManageEvents.value = hasPermission(
    getCurrentAccount()?.permissions,
    PERMISSION_KEYS.manageEvents,
  )
}

const routeViewProps = computed(() =>
  route.name === 'eventos' ? { canManageEvents: canManageEvents.value } : {},
)

onMounted(() => {
  updateEventPermissions()
  window.addEventListener('cuenta-actualizada', updateEventPermissions)
})

onBeforeUnmount(() => {
  window.removeEventListener('cuenta-actualizada', updateEventPermissions)
})
</script>

<template>
  <div class="app-shell" :class="{ 'support-layout': route.name === 'soporte' }">
    <NavBar />
    <div
      class="content-shell"
      :class="{
        'account-route': route.name === 'cuenta',
        'support-route': route.name === 'soporte',
      }"
    >
      <RouterView v-slot="{ Component }">
        <component :is="Component" v-bind="routeViewProps" />
      </RouterView>
      <Footer />
    </div>
    <RouterLink
      class="floating-support"
      :to="{ name: 'soporte' }"
      aria-label="Abrir soporte"
      title="Soporte"
    >
      ?
    </RouterLink>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 100svh;
}

.app-shell.support-layout {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100svh;
  min-height: 0;
  overflow: hidden;
}

.content-shell {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.content-shell.account-route {
  flex: 0 1 auto;
}

.content-shell.support-route {
  min-height: 0;
  overflow: hidden;
}

.account-route :deep(.site-footer) {
  margin-top: 0;
}

.support-route :deep(.site-footer) {
  display: none;
}

@media (min-width: 681px) {
  .content-shell {
    width: calc(100% - 240px);
    margin-left: 240px;
  }

  .content-shell :deep(.feed) {
    width: calc(100% - 50px);
    max-width: none;
    margin: 0 auto;
  }

  .content-shell :deep(.video-page) {
    width: min(calc(100% - 48px), 1000px);
    margin: 0 auto;
  }

  .content-shell :deep(.gp) {
    max-width: 1000px;
    margin: 0 auto;
  }
}

@media (max-width: 680px) {
  .content-shell {
    width: 100%;
  }
}

.floating-support {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 20;
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  color: #17111a;
  background: #ff70ad;
  border: 2px solid #11111a;
  border-radius: 50%;
  box-shadow: 0 6px 18px rgba(7, 8, 20, 0.35);
  font-size: 26px;
  font-weight: 800;
  line-height: 1;
  text-decoration: none;
  transition: transform 150ms ease, background-color 150ms ease;
}

.floating-support:hover,
.floating-support.router-link-active {
  background: #ffb8d5;
  transform: scale(1.06);
}

.floating-support:focus-visible {
  outline: 3px solid #71e2ff;
  outline-offset: 3px;
}

@media (max-width: 600px) {
  .floating-support {
    right: 16px;
    bottom: 16px;
    width: 48px;
    height: 48px;
    font-size: 24px;
  }
}
</style>
