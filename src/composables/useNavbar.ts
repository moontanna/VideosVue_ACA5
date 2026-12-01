import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { creatorPhotos, creators } from '../data/games'
import { getCurrentAccount, logoutAccount } from '../data/accounts'
import { getPurchasedMembershipCount } from '../data/memberships'

export function useNavbar() {
  const route = useRoute()
  const router = useRouter()
  const searchText = ref(typeof route.query.q === 'string' ? route.query.q : '')
  const menuOpen = ref(false)
  const profileMenuOpen = ref(false)
  const isLoggedIn = ref(false)
  const profileName = ref('Iniciar sesión')
  const membershipCount = ref(0)

  function updateProfileName() {
    const account = getCurrentAccount()
    isLoggedIn.value = account !== null
    profileName.value = account?.nombre.trim() || 'Iniciar sesión'
  }

  function updateMembershipCount() {
    const account = getCurrentAccount()
    membershipCount.value = account ? getPurchasedMembershipCount(account.email) : 0
  }

  watch(
    () => route.query.q,
    (query) => {
      searchText.value = typeof query === 'string' ? query : ''
    },
  )

  function search() {
    const query = searchText.value.trim()
    menuOpen.value = false
    router.push({
      name: 'home',
      query: query ? { q: query } : {},
    })
  }

  function closeProfileMenu() {
    profileMenuOpen.value = false
  }

  function logout() {
    logoutAccount()
    closeProfileMenu()
    window.dispatchEvent(new Event('cuenta-actualizada'))
    if (route.name === 'cuenta') {
      void router.push({ name: 'home' })
    }
  }

  function handleDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement

    if (!target.closest('.profile-menu')) {
      closeProfileMenu()
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      closeProfileMenu()
    }
  }

  onMounted(() => {
    updateProfileName()
    updateMembershipCount()
    document.addEventListener('click', handleDocumentClick)
    document.addEventListener('keydown', handleKeydown)
    window.addEventListener('cuenta-actualizada', updateProfileName)
    window.addEventListener('cuenta-actualizada', updateMembershipCount)
    window.addEventListener('membresia-actualizada', updateMembershipCount)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('click', handleDocumentClick)
    document.removeEventListener('keydown', handleKeydown)
    window.removeEventListener('cuenta-actualizada', updateProfileName)
    window.removeEventListener('cuenta-actualizada', updateMembershipCount)
    window.removeEventListener('membresia-actualizada', updateMembershipCount)
  })

  return {
    closeProfileMenu,
    creators,
    creatorPhotos,
    isLoggedIn,
    logout,
    membershipCount,
    menuOpen,
    profileMenuOpen,
    profileName,
    route,
    search,
    searchText,
  }
}
