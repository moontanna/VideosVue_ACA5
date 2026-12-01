<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { creatorPhotos, videos } from '../data/games.ts'
import { getCurrentAccount } from '../data/accounts'
import { readActiveMemberships } from '../data/memberships'
import { PERMISSION_KEYS } from '../data/permissions'

const props = defineProps<{
  video?: (typeof videos)[number]
}>()

const route = useRoute()
const router = useRouter()
const isDetail = computed(() => route.name === 'videocard')
const currentAccount = ref(getCurrentAccount())
const activeMemberships = ref(readMemberships())

function formatCount(count: number | undefined): string {
  return new Intl.NumberFormat('es-MX', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count ?? 0)
}

const selectedVideo = computed(() => {
  if (props.video) return props.video
  return videos.find((video) => video.id === Number(route.params.id))
})

const channelPhoto = computed(() =>
  props.video ? creatorPhotos[props.video.creador] : undefined,
)

const recommendedVideos = computed(() => {
  const currentVideo = selectedVideo.value
  if (!currentVideo) return []

  return videos
    .filter((video) => video.creador === currentVideo.creador && video.id !== currentVideo.id)
    .slice(0, 3)
})

// Se usa directamente el link (que ya viene preparado en formato embed)
const embedUrl = computed(() => selectedVideo.value?.link ?? '')
const canWatch = computed(
  () =>
    !selectedVideo.value?.soloMembresia ||
    Boolean(
      currentAccount.value?.permissions.includes(PERMISSION_KEYS.membersOnlyContent) &&
      activeMemberships.value.includes(selectedVideo.value.creador),
    ),
)

function updateMembership() {
  currentAccount.value = getCurrentAccount()
  activeMemberships.value = readMemberships()
}

function readMemberships(): string[] {
  return currentAccount.value ? readActiveMemberships(currentAccount.value.email) : []
}

function openVideo() {
  if (props.video) {
    router.push({ name: 'videocard', params: { id: props.video.id } })
  }
}

function openRecommendedVideo(videoId: number) {
  router.push({ name: 'videocard', params: { id: videoId } }).then(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  })
}

function useFallbackImage(event: Event) {
  const image = event.target as HTMLImageElement
  if (image.src.endsWith('/logoPI_TW.png')) return
  image.src = '/logoPI_TW.png'
}

onMounted(() => {
  window.addEventListener('cuenta-actualizada', updateMembership)
  window.addEventListener('membresia-actualizada', updateMembership)
})
onBeforeUnmount(() => {
  window.removeEventListener('cuenta-actualizada', updateMembership)
  window.removeEventListener('membresia-actualizada', updateMembership)
})
</script>

<template>
  <!-- Vista de Tarjeta en la Cuadrícula -->
  <article v-if="!isDetail" class="card" @click="openVideo">
    <div class="thumbnail-container">
      <img :src="video?.img" :alt="video?.titulo" class="thumbnail-img" @error="useFallbackImage" />
      <div class="play-overlay">
        <span class="play-icon" aria-hidden="true">▶</span>
      </div>
      <span class="category-badge">
        {{ video?.soloMembresia ? 'Solo membresía' : video?.categoria }}
      </span>
    </div>

    <div class="info-container">
      <div class="channel-avatar">
        <img :src="channelPhoto" :alt="video?.creador" @error="useFallbackImage" />
      </div>
      <div class="meta-info">
        <h3>{{ video?.titulo }}</h3>
        <p class="video-stats">
          <span><span aria-hidden="true">◉</span> {{ formatCount(video?.views) }} vistas</span>
          <span><span aria-hidden="true">♥</span> {{ formatCount(video?.likes) }}</span>
        </p>
        <p class="creator-name">{{ video?.creador }}</p>
      </div>
    </div>
  </article>

  <!-- Vista de Detalle / Reproductor -->
  <main v-else-if="selectedVideo" class="video-page">
    <h1>{{ selectedVideo.titulo }}</h1>
    <p class="meta">{{ selectedVideo.creador }} · {{ selectedVideo.categoria }}</p>

    <section v-if="canWatch" class="player-section">
      <iframe
        :key="selectedVideo.id"
        :src="embedUrl"
        :title="`Video de ${selectedVideo.titulo}`"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    </section>

    <section v-else class="membership-message">
      <h2>Este video requiere una membresía</h2>
      <p>Activa tu membresía para poder reproducir este contenido.</p>
      <RouterLink :to="{ name: 'membresia' }">Ver membresías</RouterLink>
    </section>

    <div class="video-detail-stats" aria-label="Estadísticas del video">
      <span class="video-detail-stat">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
        <strong>{{ formatCount(selectedVideo.views) }}</strong>
        <span>vistas</span>
      </span>
      <span class="video-detail-stat">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M20.8 8.8c0 5-8.8 11-8.8 11s-8.8-6-8.8-11a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" />
        </svg>
        <strong>{{ formatCount(selectedVideo.likes) }}</strong>
        <span>me gusta</span>
      </span>
    </div>

    <section v-if="recommendedVideos.length" class="recommendations">
      <header class="recommendations-heading">
        <div>
          <p class="recommendations-eyebrow">MÁS PARA VER</p>
          <h2>Más videos de {{ selectedVideo.creador }}</h2>
        </div>
      </header>
      <div class="recommendations-grid">
        <RouterLink
          v-for="video in recommendedVideos"
          :key="video.id"
          class="recommendation-card"
          :to="{ name: 'videocard', params: { id: video.id } }"
          @click="openRecommendedVideo(video.id)"
        >
          <div class="recommendation-thumbnail">
            <img
              :src="video.img"
              :alt="`Miniatura de ${video.titulo}`"
              loading="lazy"
              @error="useFallbackImage"
            />
            <span class="recommendation-play" aria-hidden="true">▶</span>
          </div>
          <div class="recommendation-info">
            <h3>{{ video.titulo }}</h3>
            <p>{{ video.creador }} · {{ video.categoria }}</p>
          </div>
        </RouterLink>
      </div>
    </section>
  </main>

  <!-- Vista de Error: Video no encontrado -->
  <main v-else class="video-page">
    <h1>Video no encontrado</h1>
    <RouterLink class="back-link" :to="{ name: 'home' }">← Volver a videos</RouterLink>
  </main>
</template>

<style scoped>
.card {
  background: #1a1625;
  border: 1px solid #2e2640;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.card:hover {
  transform: translateY(-4px);
  border-color: #71e2ff;
  box-shadow: 0 6px 20px rgba(113, 226, 255, 0.15);
}

.thumbnail-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #110e17;
  overflow: hidden;
}

.thumbnail-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.card:hover .thumbnail-img {
  transform: scale(1.05);
}

.play-overlay {
  position: absolute;
  inset: 0;
  background: rgba(18, 16, 25, 0.3);
  display: grid;
  place-items: center;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.card:hover .play-overlay {
  opacity: 1;
}

.play-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  padding-left: 2px;
  color: #121019;
  background: #71e2ff;
  border-radius: 50%;
  box-shadow: 0 0 15px rgba(113, 226, 255, 0.6);
  font-size: 16px;
}

.category-badge {
  position: absolute;
  bottom: 8px;
  right: 8px;
  background: rgba(18, 16, 25, 0.85);
  color: #71e2ff;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid rgba(113, 226, 255, 0.3);
}

.info-container {
  display: flex;
  gap: 12px;
  min-height: 120px;
  padding: 12px;
  background: #1a1625;
}

.channel-avatar {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid rgba(113, 226, 255, 0.3);
  background: #242030;
}

.channel-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.meta-info {
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.info-container h3 {
  margin: 0 0 4px;
  color: #f5f4fb;
  font-family: var(--heading, sans-serif);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  display: -webkit-box;
  min-height: 2.6em;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.creator-name {
  margin: 0;
  color: #a09cb0;
  font-size: 12px;
}

.video-stats {
  display: grid;
  gap: 2px;
  margin: 2px 0;
  color: #cbc9d7;
  font-size: 11px;
}

.video-stats span span {
  color: #71e2ff;
}

.video-page {
  width: min(100% - 48px, 1000px);
  margin: 0 auto;
  padding: 32px 0 56px;
}

.video-page h1 {
  margin: 24px 0 6px;
  color: #f5f4fb;
  font-size: var(--heading-xl, 2rem);
}

.back-link,
.player-section a,
.membership-message a {
  color: #71e2ff;
}

.video-detail-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 14px;
}

.video-detail-stat {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  gap: 7px;
  padding: 0 14px;
  color: #cbc9d7;
  background: #1a1625;
  border: 1px solid #2e2640;
  border-radius: 10px;
  font-size: 13px;
}

.video-detail-stat svg {
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  stroke: #71e2ff;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.video-detail-stat strong {
  color: #f5f4fb;
}

.player-section {
  margin-top: 24px;
}

iframe {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border: 0;
  border-radius: 15px;
}

.membership-message {
  margin-top: 24px;
  padding: 28px;
  color: #f5f4fb;
  background: #20202b;
  border: 1px solid #383846;
  border-radius: 15px;
}

.membership-message h2 {
  margin-top: 0;
  font-size: var(--heading-lg, 1.5rem);
}

.recommendations {
  margin-top: 38px;
}

.recommendations-heading {
  margin-bottom: 16px;
}

.recommendations-eyebrow {
  margin: 0 0 5px;
  color: #71e2ff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.6px;
}

.recommendations-heading h2 {
  margin: 0;
  color: #f5f4fb;
  font-size: 21px;
}

.recommendations-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.recommendation-card {
  overflow: hidden;
  color: inherit;
  background: #1a1625;
  border: 1px solid #2e2640;
  border-radius: 12px;
  text-align: left;
  text-decoration: none;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.recommendation-card:hover {
  transform: translateY(-3px);
  border-color: #71e2ff;
}

.recommendation-thumbnail {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #110e17;
}

.recommendation-thumbnail img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.recommendation-play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #71e2ff;
  background: rgba(18, 16, 25, 0.22);
  font-size: 28px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.recommendation-card:hover .recommendation-play,
.recommendation-card:focus-visible .recommendation-play {
  opacity: 1;
}

.recommendation-info {
  padding: 12px;
}

.recommendation-info h3 {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: #f5f4fb;
  font-size: 14px;
  line-height: 1.35;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.recommendation-info p {
  margin: 7px 0 0;
  color: #a09cb0;
  font-size: 12px;
}

@media (max-width: 600px) {
  .video-page {
    width: min(100% - 28px, 1000px);
  }

  .recommendations-grid {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 601px) and (max-width: 820px) {
  .recommendations-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>