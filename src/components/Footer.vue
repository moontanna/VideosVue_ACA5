<script setup lang="ts">
const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <p>© {{ currentYear }} Orbital · Todos los derechos reservados.</p>
  </footer>
</template>

<style scoped>
.site-footer {
  margin-top: auto;
  padding: 20px 24px;
  color: #a7a5b5;
  background: #11111a;
  border-top: 1px solid rgba(102, 222, 255, 0.24);
  text-align: center;
}

.site-footer p {
  font-size: 13px;
}
</style>
