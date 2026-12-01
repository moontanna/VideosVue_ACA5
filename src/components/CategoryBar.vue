<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    categories?: string[]
    selectedCategory?: string
  }>(),
  {
    categories: () => [],
    selectedCategory: 'Todas',
  },
)

const emit = defineEmits<{
  'update:selectedCategory': [category: string]
}>()

const visibleCategories = computed(() => props.categories.slice(0, 5))
const additionalCategories = computed(() => props.categories.slice(5))
const filtersOpen = ref(false)

function selectCategory(category: string) {
  emit('update:selectedCategory', category)
  filtersOpen.value = false
}
</script>

<template>
  <section class="category-section" aria-label="Filtrar videos por categoría">
    <div class="category-bar">
      <div v-if="additionalCategories.length" class="filter-menu">
        <button
          class="category-button filter-toggle"
          :class="{ active: additionalCategories.includes(selectedCategory) }"
          type="button"
          aria-controls="additional-category-filters"
          :aria-expanded="filtersOpen"
          @click="filtersOpen = !filtersOpen"
        >
          Filtros
        </button>
      </div>

      <button
        class="category-button"
        :class="{ active: selectedCategory === 'Todas' }"
        type="button"
        :aria-pressed="selectedCategory === 'Todas'"
        @click="selectCategory('Todas')"
      >
        Todas
      </button>

      <button
        v-for="category in visibleCategories"
        :key="category"
        class="category-button"
        :class="{ active: selectedCategory === category }"
        type="button"
        :aria-pressed="selectedCategory === category"
        @click="selectCategory(category)"
      >
        {{ category }}
      </button>
    </div>

    <div
      v-show="filtersOpen"
      id="additional-category-filters"
      class="filter-options"
      aria-label="Más categorías"
    >
      <button
        v-for="category in additionalCategories"
        :key="category"
        class="category-button"
        :class="{ active: selectedCategory === category }"
        type="button"
        :aria-pressed="selectedCategory === category"
        @click="selectCategory(category)"
      >
        {{ category }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.category-section {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 10px;
}

.category-bar {
  display: flex;
  width: 100%;
  box-sizing: border-box;
  min-height: 56px;
  align-items: center;
  flex-wrap: wrap;
  padding: 10px 0;
  gap: 10px;
  background: transparent;
}

.category-button {
  flex: 0 0 auto;
  padding: 8px 16px;
  color: #cbc9d7;
  background: rgba(26, 22, 37, 0.9);
  border: 1px solid #383246;
  border-radius: 999px;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease;
}

.category-button:hover,
.category-button.active {
  color: #11111a;
  background: #71e2ff;
  border-color: #71e2ff;
}

.category-button:focus-visible {
  outline: 2px solid #ff70ad;
  outline-offset: 2px;
}

.filter-menu {
  display: flex;
}

.filter-options {
  display: grid;
  width: 100%;
  box-sizing: border-box;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 8px;
  max-height: min(50vh, 320px);
  overflow-y: auto;
  padding: 14px;
  background: linear-gradient(145deg, rgba(32, 29, 43, 0.98), rgba(24, 21, 33, 0.98));
  border: 1px solid rgba(113, 226, 255, 0.22);
  border-radius: 14px;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
  scrollbar-color: #5a5668 #1a1625;
  scrollbar-width: thin;
}

.filter-options .category-button {
  width: 100%;
  min-width: 0;
  border-radius: 10px;
  text-align: left;
  white-space: normal;
}

@media (max-width: 600px) {
  .category-bar {
    min-height: 50px;
    padding: 8px 0;
  }
}
</style>