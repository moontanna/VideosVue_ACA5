<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { cartItems, cartTotal, clearCart } from '../data/cart'
import { getCurrentAccount } from '../data/accounts'
import { recordPurchase } from '../data/purchases'
import PaymentCardForm from './PaymentCardForm.vue'
import PaymentWindow from './PaymentWindow.vue'

const paymentError = ref('')
const paymentDetails = ref({ cardholder: '', cardNumber: '', expiry: '', cvv: '' })
const currentAccount = ref(getCurrentAccount())
const purchaseComplete = ref(false)

function updateCurrentAccount() {
  currentAccount.value = getCurrentAccount()
}

onMounted(() => window.addEventListener('cuenta-actualizada', updateCurrentAccount))
onBeforeUnmount(() => window.removeEventListener('cuenta-actualizada', updateCurrentAccount))

const formatPrice = (price: number) =>
  price.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })

function submitPayment() {
  paymentError.value = ''
  updateCurrentAccount()

  if (!currentAccount.value) {
    paymentError.value = 'Inicia sesión con tu correo para registrar la compra.'
    return
  }

  try {
    recordPurchase(currentAccount.value.email, cartItems.value)
    clearCart()
    purchaseComplete.value = true
    paymentDetails.value = { cardholder: '', cardNumber: '', expiry: '', cvv: '' }
    window.dispatchEvent(new Event('compras-actualizadas'))
  } catch (error) {
    console.error('No se pudo registrar la compra.', error)
    paymentError.value = 'No se pudo registrar la compra. Inténtalo de nuevo.'
  }
}
</script>

<template>
  <PaymentWindow
    eyebrow="ORBITAL MARKET"
    title="Pago de tu compra"
    description="Revisa tu pedido e ingresa los datos de pago."
  >
    <section v-if="purchaseComplete" class="order-success" role="status">
      <h2>Compra registrada</h2>
      <p>El pedido quedó guardado en el historial de {{ currentAccount?.email }}.</p>
      <RouterLink class="back-link" :to="{ name: 'cuenta' }">Ver historial de compras</RouterLink>
      <RouterLink class="back-link" :to="{ name: 'tienda' }">Volver a la tienda</RouterLink>
    </section>

    <template v-else-if="cartItems.length">
      <p v-if="!currentAccount" class="login-required">
        Inicia sesión con tu correo para registrar la compra.
        <RouterLink :to="{ name: 'cuenta' }">Ir a mi cuenta</RouterLink>
      </p>

      <template v-else>
        <section class="order-summary" aria-label="Resumen del pedido">
          <h2>Resumen del pedido</h2>
          <ul class="order-items">
            <li v-for="item in cartItems" :key="item.game.titulo">
              <span>{{ item.game.titulo }} × {{ item.quantity }}</span>
              <strong>{{ formatPrice(item.game.precio * item.quantity) }}</strong>
            </li>
          </ul>
          <div class="order-total">
            <strong>Total a pagar</strong>
            <strong>{{ formatPrice(cartTotal) }}</strong>
          </div>
        </section>
        <p class="payment-notice">
          Al confirmar, el pedido se registrará en tu cuenta. Los datos de tarjeta no se guardan.
        </p>
        <PaymentCardForm
          v-model:cardholder="paymentDetails.cardholder"
          v-model:card-number="paymentDetails.cardNumber"
          v-model:expiry="paymentDetails.expiry"
          v-model:cvv="paymentDetails.cvv"
          :error="paymentError"
          :submit-label="`Confirmar pedido por ${formatPrice(cartTotal)}`"
          @submit="submitPayment"
        />
        <RouterLink class="back-link" :to="{ name: 'carrito' }">Volver al carrito</RouterLink>
      </template>
    </template>

    <section v-else class="empty-payment">
      <h2>No hay productos para pagar</h2>
      <p>Agrega juegos a tu carrito para iniciar una compra.</p>
      <RouterLink class="back-link" :to="{ name: 'tienda' }">Ir a la tienda</RouterLink>
    </section>
  </PaymentWindow>
</template>

<style scoped>
.order-summary { margin-top: 22px; padding: 16px; background: #11111a; border: 1px solid #383846; border-radius: 8px; }
.order-summary h2, .empty-payment h2 { margin: 0 0 16px; font-size: 16px; }
.order-items { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
.order-items li, .order-total { display: flex; justify-content: space-between; gap: 16px; }
.order-items li { color: #c3bfce; font-size: 14px; }
.order-items strong { color: #f5f4fb; white-space: nowrap; }
.order-total { margin-top: 16px; padding-top: 14px; border-top: 1px solid #383846; font-size: 15px; }
.order-total strong:last-child { color: #71e2ff; }
.payment-notice { margin: 18px 0 0; color: #ffcf8a; font-size: 12px; line-height: 1.5; }
.login-required { margin-top: 20px; padding: 12px; color: #ffcf8a; background: rgba(255, 207, 138, .1); border: 1px solid rgba(255, 207, 138, .35); border-radius: 7px; font-size: 14px; }
.login-required a { color: #71e2ff; }
.order-success { margin-top: 22px; padding: 20px; background: #11111a; border: 1px solid #383846; border-radius: 10px; }
.order-success h2 { margin: 0 0 8px; font-size: 19px; }
.order-success p { color: #cbc9d7; font-size: 14px; }
.empty-payment > p { margin: 0 0 18px; color: #aaa5b7; font-size: 14px; }
.back-link { display: inline-block; margin: 18px 18px 0 0; color: #71e2ff; font-size: 14px; font-weight: 700; text-decoration: none; }
.back-link:hover { color: #ffb8d5; }
</style>
