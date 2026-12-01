<script setup lang="ts">
defineProps<{
  submitLabel: string
  error?: string
}>()

const emit = defineEmits<{
  submit: []
}>()

const cardholder = defineModel<string>('cardholder', { required: true })
const cardNumber = defineModel<string>('cardNumber', { required: true })
const expiry = defineModel<string>('expiry', { required: true })
const cvv = defineModel<string>('cvv', { required: true })
</script>

<template>
  <form class="payment-form" @submit.prevent="emit('submit')">

    <label for="cardholder">Nombre del titular</label>
    <input
      id="cardholder"
      v-model="cardholder"
      type="text"
      autocomplete="cc-name"
      required
    >

    <label for="card-number">Número de tarjeta</label>
    <input
      id="card-number"
      v-model="cardNumber"
      type="text"
      autocomplete="cc-number"
      placeholder="Número de la tarjeta"
      required
    >

    <div class="payment-row">
      <div>
        <label for="expiry">Vencimiento</label>
        <input
          id="expiry"
          v-model="expiry"
          type="text"
          placeholder="MM/AA"
          required
        >
      </div>

      <div>
        <label for="cvv">CVV</label>
        <input
          id="cvv"
          v-model="cvv"
          type="text"
          placeholder="***"
          required
        >
      </div>
    </div>

    <p v-if="error" class="payment-error" role="alert">
      {{ error }}
    </p>

    <button type="submit">
      {{ submitLabel }}
    </button>

  </form>
</template>

<style scoped>
label {
  display: block;
  margin-top: 0;
}

input {
  box-sizing: border-box;
  width: 100%;
  margin-top: 0;
  padding: 9px 11px;
  color: #f5f4fb;
  background: #11111a;
  border: 1px solid #383846;
  border-radius: 8px;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

input:focus {
  border-color: #71e2ff;
  outline: none;
  box-shadow: 0 0 0 3px rgba(113, 226, 255, 0.12);
}

.payment-form {
  display: grid;
  gap: 7px;
  margin-top: 0;
}

.payment-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.payment-row div {
  display: grid;
  gap: 7px;
}

.payment-row input {
  margin-top: 0;
}

button {
  margin-top: 3px;
  padding: 10px 14px;
  color: #17111a;
  background: linear-gradient(110deg, #71e2ff, #a4efff);
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 700;
  transition: filter 150ms ease, transform 150ms ease;
}

button:hover {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.payment-error {
  margin: 4px 0 0;
  color: #ff9dbf;
  font-size: 14px;
}
</style>