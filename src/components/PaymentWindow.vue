<script setup lang="ts">
defineProps<{
  eyebrow: string
  title: string
  description: string
}>()
</script>

<template>
  <main class="payment-page">
    <section class="payment-panel">
      <header class="payment-heading">
        <p class="eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p class="intro">{{ description }}</p>
        <slot name="notice" />
      </header>
      <div class="payment-content">
        <slot />
      </div>
    </section>
  </main>
</template>

<style scoped>
.payment-page {
  display: grid;
  flex: 1;
  min-height: 0;
  box-sizing: border-box;
  padding: 12px 24px;
  place-items: center;
}

.payment-panel {
  box-sizing: border-box;
  display: grid;
  gap: 14px;
  width: min(100%, 820px);
  padding: 20px 24px;
  color: #f5f4fb;
  background: linear-gradient(145deg, #242431, #1c1c27);
  border: 1px solid #383846;
  border-radius: 18px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
}

.payment-heading {
  grid-column: 1 / -1;
}

.payment-content {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  grid-template-rows: auto auto auto;
  align-items: start;
  gap: 8px 24px;
}

.payment-content :deep(.creator-picker) {
  grid-column: 1;
  grid-row: 1;
}

.payment-content :deep(.login-required),
.payment-content :deep(.active-message) {
  grid-column: 1;
  grid-row: 2;
}

.payment-content :deep(.back-link) {
  grid-column: 1;
  grid-row: 3;
  margin-top: 4px;
}

.payment-content :deep(.payment-form) {
  grid-column: 2;
  grid-row: 1 / span 3;
  gap: 7px;
  margin-top: 0;
  box-sizing: border-box;
  padding: 16px;
  background: linear-gradient(145deg, #1b1b26, #15151e);
  border: 1px solid #383846;
  border-radius: 14px;
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.04);
}

.eyebrow {
  margin: 0 0 8px;
  color: #71e2ff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.8px;
}

h1 {
  margin: 0;
  font-size: clamp(24px, 2.8vw, 32px);
  line-height: 1.15;
}

.intro {
  margin-top: 8px;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.5;
}

.payment-heading :deep(.login-required) {
  box-sizing: border-box;
  width: 100%;
  margin: 9px 0 0;
  padding: 7px 12px;
  font-size: 13px;
  line-height: 1.45;
  text-align: center;
}

@media (max-height: 700px) and (min-width: 761px) {
  .payment-page {
    padding-top: 6px;
    padding-bottom: 6px;
  }

  .payment-panel {
    gap: 10px;
    padding: 16px 20px;
  }

  .payment-content :deep(.payment-form) {
    padding: 12px;
  }
}

@media (max-width: 760px) {
  .payment-page {
    padding: 16px;
  }

  .payment-panel {
    width: min(100%, 520px);
    gap: 16px;
    padding: 20px;
  }

  .payment-content {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto;
    gap: 8px;
  }

  .payment-content :deep(label[for='creator']),
  .payment-content :deep(.creator-picker),
  .payment-content :deep(#creator),
  .payment-content :deep(.login-required),
  .payment-content :deep(.active-message),
  .payment-content :deep(.back-link),
  .payment-content :deep(.payment-form) {
    grid-column: 1;
    grid-row: auto;
  }

  .payment-content :deep(.payment-form) {
    grid-row: auto;
    margin-top: 8px;
  }
}
</style>
