<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { creatorPhotos, creators } from '../data/games'
import { getCurrentAccount } from '../data/accounts'
import { activateMembership as saveMembership, readActiveMemberships } from '../data/memberships'
import PaymentCardForm from './PaymentCardForm.vue'
import PaymentWindow from './PaymentWindow.vue'

const accountEmail = ref(getCurrentAccount()?.email ?? '')
const activeMemberships = ref(accountEmail.value ? readActiveMemberships(accountEmail.value) : [])
const selectedCreator = ref(creators[0] ?? '')
const paymentDetails = ref({ cardholder: '', cardNumber: '', expiry: '', cvv: '' })
const paymentError = ref('')
const isLoggedIn = ref(Boolean(accountEmail.value))

const selectedMembershipIsActive = computed(() =>
  activeMemberships.value.includes(selectedCreator.value),
)
const selectedCreatorPhoto = computed(() =>
  creatorPhotos[selectedCreator.value] || '/logoPI_TW.png',
)

function updateLoginStatus() {
  accountEmail.value = getCurrentAccount()?.email ?? ''
  isLoggedIn.value = Boolean(accountEmail.value)
  updateMemberships()
}

function updateMemberships() {
  activeMemberships.value = accountEmail.value ? readActiveMemberships(accountEmail.value) : []
}

function activateMembership() {
  paymentError.value = ''
  updateLoginStatus()

  if (!isLoggedIn.value) {
    paymentError.value = 'Debes iniciar sesión antes de activar la membresía.'
    return
  }

  if (Object.values(paymentDetails.value).some((value) => !value.trim())) {
    paymentError.value = 'Completa todos los datos de la tarjeta.'
    return
  }

  try {
    activeMemberships.value = saveMembership(accountEmail.value, selectedCreator.value)
    paymentDetails.value = { cardholder: '', cardNumber: '', expiry: '', cvv: '' }
    window.dispatchEvent(new Event('cuenta-actualizada'))
    window.dispatchEvent(new Event('membresia-actualizada'))
  } catch (error) {
    console.error('No se pudo activar la membresía.', error)
    paymentError.value = 'No se pudo activar la membresía. Inténtalo de nuevo.'
  }
}

onMounted(() => {
  window.addEventListener('cuenta-actualizada', updateLoginStatus)
  window.addEventListener('membresia-actualizada', updateMemberships)
})
onBeforeUnmount(() => {
  window.removeEventListener('cuenta-actualizada', updateLoginStatus)
  window.removeEventListener('membresia-actualizada', updateMemberships)
})
</script>

<template>
  <PaymentWindow
    eyebrow="MEMBRESÍAS POR CANAL"
    title="Elige al creador que quieres apoyar"
    description="Cada membresía desbloquea los videos exclusivos de un solo canal."
  >
    <template #notice>
      <p v-if="!isLoggedIn && !selectedMembershipIsActive" class="login-required">
        Para activar una membresía necesitas tener una sesión iniciada.
        <RouterLink :to="{ name: 'cuenta' }">Iniciar sesión</RouterLink>
      </p>
    </template>

    <div class="creator-picker">
      <label for="creator">Canal</label>
      <select id="creator" v-model="selectedCreator">
        <option v-for="creator in creators" :key="creator" :value="creator">{{ creator }}</option>
      </select>
      <div class="selected-creator">
        <img :src="selectedCreatorPhoto" :alt="`Foto de ${selectedCreator}`">
        <div>
          <strong>{{ selectedCreator }}</strong>
          <span>Canal seleccionado</span>
        </div>
      </div>
    </div>

    <template v-if="selectedMembershipIsActive">
      <p class="active-message">Ya tienes activa la membresía de {{ selectedCreator }}.</p>
      <RouterLink class="back-link" :to="{ name: 'home' }">Ver videos de {{ selectedCreator }}</RouterLink>
    </template>

    <template v-else>
      <PaymentCardForm
        v-model:cardholder="paymentDetails.cardholder"
        v-model:card-number="paymentDetails.cardNumber"
        v-model:expiry="paymentDetails.expiry"
        v-model:cvv="paymentDetails.cvv"
        :error="paymentError"
        :submit-label="`Pagar membresía de ${selectedCreator}`"
        @submit="activateMembership"
      />
    </template>
  </PaymentWindow>
</template>

<style scoped>
.active-message {
  margin-top: 10px;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.5;
}

.creator-picker {
  display: grid;
  gap: 8px;
}

label {
  display: block;
  color: #dedce8;
  font-size: 13px;
  font-weight: 700;
}

select {
  box-sizing: border-box;
  width: 100%;
  margin-top: 10px;
  padding: 11px 12px;
  color: #f5f4fb;
  background: #11111a;
  border: 1px solid #383846;
  border-radius: 8px;
}

.selected-creator {
  display: grid;
  justify-items: center;
  gap: 6px;
  min-width: 0;
  padding: 12px;
  background: rgba(113, 226, 255, 0.06);
  border: 1px solid rgba(113, 226, 255, 0.16);
  border-radius: 12px;
  text-align: center;
}

.selected-creator img {
  width: 104px;
  height: 104px;
  object-fit: cover;
  border: 2px solid rgba(113, 226, 255, 0.65);
  border-radius: 50%;
}

.selected-creator div {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.selected-creator strong {
  overflow: hidden;
  color: #f5f4fb;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selected-creator span {
  color: var(--muted);
  font-size: 12px;
}

.login-required {
  margin-top: 20px;
  padding: 12px;
  color: #ffcf8a;
  background: rgba(255, 207, 138, 0.1);
  border: 1px solid rgba(255, 207, 138, 0.35);
  border-radius: 7px;
  font-size: 14px;
}

.login-required a,
.back-link {
  color: #71e2ff;
}
</style>
