<script setup lang="ts">
import { cartItems, cartTotal, removeFromCart, setCartQuantity } from '../data/cart'

const formatPrice = (price: number) =>
  price.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
</script>

<template>
  <main class="cart-page">
    <header class="cart-heading">
      <div>
        <p class="eyebrow">ORBITAL MARKET</p>
        <h1>Tu carrito</h1>
        <p class="cart-subtitle">Revisa los juegos que elegiste antes de continuar.</p>
      </div>
      <RouterLink class="continue-link" :to="{ name: 'tienda' }">Seguir explorando</RouterLink>
    </header>

    <div v-if="cartItems.length" class="cart-layout">
      <section class="cart-items" aria-label="Juegos en el carrito">
        <article v-for="item in cartItems" :key="item.game.titulo" class="cart-item">
          <img class="game-cover" :src="item.game.imagen" :alt="`Portada de ${item.game.titulo}`">
          <div class="game-details">
            <h2>{{ item.game.titulo }}</h2>
            <p>{{ formatPrice(item.game.precio) }} por juego</p>
            <button class="remove-button" type="button" @click="removeFromCart(item.game.titulo)">
              Quitar
            </button>
          </div>
          <div class="item-controls">
            <div class="quantity-control" :aria-label="`Cantidad de ${item.game.titulo}`">
              <button
                type="button"
                :aria-label="`Quitar una unidad de ${item.game.titulo}`"
                @click="setCartQuantity(item.game.titulo, item.quantity - 1)"
              >−</button>
              <span>{{ item.quantity }}</span>
              <button
                type="button"
                :aria-label="`Agregar una unidad de ${item.game.titulo}`"
                @click="setCartQuantity(item.game.titulo, item.quantity + 1)"
              >+</button>
            </div>
            <strong>{{ formatPrice(item.game.precio * item.quantity) }}</strong>
          </div>
        </article>
      </section>

      <aside class="order-summary" aria-label="Resumen de compra">
        <h2>Resumen</h2>
        <div class="summary-line">
          <span>Juegos ({{ cartItems.reduce((count, item) => count + item.quantity, 0) }})</span>
          <span>{{ formatPrice(cartTotal) }}</span>
        </div>
        <div class="summary-total">
          <strong>Total</strong>
          <strong>{{ formatPrice(cartTotal) }}</strong>
        </div>
        <p class="summary-note">El total corresponde a los juegos seleccionados.</p>
        <RouterLink class="pay-button" :to="{ name: 'pago' }">Ir a pagar</RouterLink>
      </aside>
    </div>

    <section v-else class="empty-cart">
      <span aria-hidden="true">▱</span>
      <h2>Tu carrito está vacío</h2>
      <p>Agrega juegos desde la tienda y aquí aparecerán junto con el total.</p>
      <RouterLink class="shop-link" :to="{ name: 'tienda' }">Ir a la tienda</RouterLink>
    </section>
  </main>
</template>

<style scoped>
.cart-page { width: min(calc(100% - 48px), 1080px); margin: 0 auto; padding: 42px 0 70px; color: #f5f4fb; text-align: left; }
.cart-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-bottom: 30px; }
.eyebrow { margin: 0 0 8px; color: #71e2ff; font-size: 11px; font-weight: 800; letter-spacing: 2px; }
.cart-heading h1 { margin: 0; font-size: clamp(30px, 4vw, 42px); }
.cart-subtitle { margin: 8px 0 0; color: #aaa5b7; font-size: 14px; }
.continue-link, .shop-link { color: #71e2ff; font-size: 14px; font-weight: 700; text-decoration: none; }
.continue-link:hover, .shop-link:hover { color: #ffb8d5; }
.cart-layout { display: grid; grid-template-columns: minmax(0, 1fr) 300px; align-items: start; gap: 24px; }
.cart-items { display: grid; gap: 12px; }
.cart-item { display: flex; align-items: center; gap: 18px; padding: 16px; background: #20202b; border: 1px solid #383846; border-radius: 12px; }
.game-cover { width: 140px; aspect-ratio: 16 / 9; object-fit: cover; background: #11111a; border-radius: 7px; }
.game-details { flex: 1; min-width: 0; }
.game-details h2, .order-summary h2 { margin: 0; color: #f5f4fb; font-size: 17px; }
.game-details p { margin: 7px 0; color: #aaa5b7; font-size: 13px; }
.remove-button { padding: 0; color: #ff8bb5; background: none; border: 0; font-size: 12px; cursor: pointer; }
.remove-button:hover { color: #ffc0d7; text-decoration: underline; }
.item-controls { display: grid; justify-items: end; gap: 12px; }
.item-controls strong { color: #71e2ff; font-size: 14px; white-space: nowrap; }
.quantity-control { display: inline-flex; align-items: center; gap: 12px; }
.quantity-control button { width: 28px; height: 28px; color: #f5f4fb; background: #302a3a; border: 1px solid #56415e; border-radius: 6px; cursor: pointer; }
.quantity-control button:hover { color: #11111a; background: #71e2ff; }
.quantity-control span { min-width: 14px; text-align: center; font-size: 13px; }
.order-summary { padding: 20px; background: #20202b; border: 1px solid #383846; border-radius: 12px; }
.order-summary h2 { margin-bottom: 20px; }
.summary-line, .summary-total { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; }
.summary-line { color: #aaa5b7; }
.summary-total { margin-top: 16px; padding-top: 16px; color: #f5f4fb; border-top: 1px solid #383846; font-size: 16px; }
.summary-total strong:last-child { color: #71e2ff; }
.summary-note { margin: 14px 0 0; color: #8d8798; font-size: 11px; line-height: 1.5; }
.pay-button { display: block; margin-top: 18px; padding: 12px 16px; color: #17111a; background: #71e2ff; border-radius: 8px; font-size: 14px; font-weight: 800; text-align: center; text-decoration: none; }
.pay-button:hover { background: #ffb8d5; }
.pay-button:focus-visible { outline: 3px solid #ffb8d5; outline-offset: 3px; }
.empty-cart { padding: 56px 24px; background: #20202b; border: 1px solid #383846; border-radius: 14px; text-align: center; }
.empty-cart > span { color: #71e2ff; font-size: 36px; }
.empty-cart h2 { margin: 12px 0 8px; font-size: 22px; }
.empty-cart p { margin: 0 0 20px; color: #aaa5b7; font-size: 14px; }
.shop-link { display: inline-block; padding: 11px 16px; color: #17111a; background: #71e2ff; border-radius: 8px; }
.shop-link:hover { color: #17111a; background: #ffb8d5; }
@media (max-width: 760px) {
  .cart-page { width: min(100% - 28px, 1080px); padding-top: 28px; }
  .cart-heading { align-items: flex-start; flex-direction: column; }
  .cart-layout { grid-template-columns: 1fr; }
  .cart-item { align-items: flex-start; flex-wrap: wrap; }
  .game-cover { width: 110px; }
  .item-controls { flex: 1 1 100%; flex-direction: row; align-items: center; justify-content: space-between; }
}
</style>