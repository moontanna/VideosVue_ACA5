<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
    getCurrentAccount,
    loginAccount,
    logoutAccount,
    registerAccount,
    type AccountProfile,
} from '../data/accounts'
import { getPurchaseHistory, type PurchaseRecord } from '../data/purchases'

type AccountFormData = Omit<AccountProfile, 'permissions'>
type AccountMode = 'register' | 'login'

const emptyAccountForm = (): AccountFormData => ({
    nombre: '',
    email: '',
})

const loggedAccount = ref(getCurrentAccount())
const isLoggedIn = computed(() => loggedAccount.value !== null)
const accountMode = ref<AccountMode>('register')
const datos = ref<AccountFormData>(emptyAccountForm())
const email = ref(loggedAccount.value?.email ?? '')
const password = ref('')
const formError = ref('')
const isSubmitting = ref(false)
const purchaseHistory = ref<PurchaseRecord[]>([])
const historyError = ref('')
function updatePurchaseHistory() {
    historyError.value = ''
    if (!loggedAccount.value) {
        purchaseHistory.value = []
        return
    }

    try {
        purchaseHistory.value = getPurchaseHistory(loggedAccount.value.email)
    } catch (error) {
        console.error('No se pudo cargar el historial de compras.', error)
        historyError.value = 'No se pudo cargar el historial de compras.'
    }
}

async function submitAccount() {
    if (isSubmitting.value) return
    isSubmitting.value = true
    formError.value = ''

    try {
        if (accountMode.value === 'register') {
            const profile = await registerAccount({ ...datos.value, email: email.value }, password.value)
            loggedAccount.value = profile
            datos.value = { ...profile }
        } else {
            loggedAccount.value = await loginAccount(email.value, password.value)
            datos.value = { ...loggedAccount.value }
        }

        password.value = ''
        updatePurchaseHistory()
        window.dispatchEvent(new Event('cuenta-actualizada'))
    } catch (error) {
        console.error('No se pudo completar el acceso a la cuenta.', error)
        formError.value = error instanceof Error ? error.message : 'No se pudo completar el acceso.'
    } finally {
        isSubmitting.value = false
    }
}

function changeAccountMode(mode: AccountMode) {
    accountMode.value = mode
    formError.value = ''
}

function cerrarSesion() {
    logoutAccount()
    loggedAccount.value = null
    datos.value = emptyAccountForm()
    email.value = ''
    password.value = ''
    purchaseHistory.value = []
    window.dispatchEvent(new Event('cuenta-actualizada'))
}

function formatPrice(price: number): string {
    return price.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
}

function formatDate(date: string): string {
    return new Intl.DateTimeFormat('es-MX', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(date))
}

onMounted(() => window.addEventListener('compras-actualizadas', updatePurchaseHistory))
onBeforeUnmount(() => window.removeEventListener('compras-actualizadas', updatePurchaseHistory))

updatePurchaseHistory()
</script>

<template>
    <main class="account-page">
        <section v-if="!isLoggedIn" class="account-panel auth-panel">
            <p class="eyebrow">CUENTA ORBITAL</p>
            <h1>{{ accountMode === 'register' ? 'Crea tu cuenta' : 'Inicia sesión' }}</h1>
            <p class="intro">
                {{ accountMode === 'register' ? 'Regístrate con tu correo para guardar tus compras y eventos.' : 'Accede con el correo de tu cuenta.' }}
            </p>

            <div class="auth-modes" aria-label="Tipo de acceso">
                <button
                    type="button"
                    :class="{ active: accountMode === 'register' }"
                    :aria-pressed="accountMode === 'register'"
                    @click="changeAccountMode('register')"
                >
                    Crear cuenta
                </button>
                <button
                    type="button"
                    :class="{ active: accountMode === 'login' }"
                    :aria-pressed="accountMode === 'login'"
                    @click="changeAccountMode('login')"
                >
                    Iniciar sesión
                </button>
            </div>

            <form class="login-form" @submit.prevent="submitAccount">
                <template v-if="accountMode === 'register'">
                    <div class="form-field">
                        <label for="nombre">Nombre</label>
                        <input id="nombre" v-model="datos.nombre" type="text" required autocomplete="given-name">
                    </div>
                </template>

                <div class="form-field email-field">
                    <label for="email">Correo electrónico</label>
                    <input id="email" v-model="email" type="email" required autocomplete="email">
                </div>

                <div class="form-field password-field">
                    <label for="password">Contraseña</label>
                    <input
                        id="password"
                        v-model="password"
                        type="password"
                        required
                        minlength="6"
                        :autocomplete="accountMode === 'register' ? 'new-password' : 'current-password'"
                    >
                </div>

                <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
                <button type="submit" :disabled="isSubmitting">
                    {{ isSubmitting ? 'Procesando...' : accountMode === 'register' ? 'Crear cuenta' : 'Iniciar sesión' }}
                </button>
            </form>
        </section>

        <section v-else-if="loggedAccount" class="account-panel account-panel-wide">
            <p class="eyebrow">CUENTA ORBITAL</p>
            <h1>Bienvenido, {{ loggedAccount.nombre }}</h1>
            <p class="intro">Sesión iniciada con {{ loggedAccount.email }}.</p>

            <dl class="profile-data">
                <div v-if="loggedAccount.permissions.length"><dt>Permisos</dt><dd>{{ loggedAccount.permissions.join(', ') }}</dd></div>
            </dl>

            <section id="historial-compras" class="purchase-history" aria-labelledby="purchase-history-title">
                <h2 id="purchase-history-title">Historial de compras</h2>
                <p v-if="historyError" class="form-error" role="alert">{{ historyError }}</p>
                <p v-else-if="!purchaseHistory.length" class="empty-history">Aún no tienes compras registradas.</p>
                <article v-for="purchase in purchaseHistory" :key="purchase.id" class="purchase-card">
                    <header>
                        <strong>{{ formatDate(purchase.createdAt) }}</strong>
                        <strong>{{ formatPrice(purchase.total) }}</strong>
                    </header>
                    <ul>
                        <li v-for="item in purchase.items" :key="item.title">
                            {{ item.title }} × {{ item.quantity }}
                        </li>
                    </ul>
                </article>
            </section>

            <button type="button" class="logout-button" @click="cerrarSesion">Cerrar sesión</button>
        </section>
    </main>
</template>

<style scoped>
.account-page {
    display: grid;
    padding: 24px;
    box-sizing: border-box;
    place-items: start center;
}

.account-panel {
    width: min(100%, 430px);
    box-sizing: border-box;
    padding: 32px;
    color: #f5f4fb;
    background: #20202b;
    border: 1px solid #383846;
    border-radius: 15px;
    text-align: left;
}

.auth-panel {
    width: min(100%, 620px);
}

.account-panel-wide {
    width: min(100%, 760px);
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
    font-size: var(--heading-xl);
    line-height: 1.15;
}

.intro {
    margin-top: 10px;
    color: var(--muted);
    font-size: 15px;
    line-height: 1.5;
}

.auth-modes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    margin-top: 22px;
    padding: 4px;
    background: #11111a;
    border: 1px solid #383846;
    border-radius: 9px;
}

.auth-modes button {
    margin: 0;
    padding: 9px 10px;
    color: #cbc9d7;
    background: transparent;
    border-radius: 6px;
    font-size: 13px;
}

.auth-modes button.active {
    color: #17111a;
    background: #71e2ff;
}

.login-form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 20px;
}

.form-field {
    display: grid;
    align-content: start;
    gap: 6px;
    min-width: 0;
}

.email-field,
.password-field {
    grid-column: 1 / -1;
}

.login-form .form-error,
.login-form > button {
    grid-column: 1 / -1;
}

input,
select {
    box-sizing: border-box;
    width: 100%;
    padding: 11px 12px;
    color: #f5f4fb;
    background: #11111a;
    border: 1px solid #383846;
    border-radius: 7px;
}

.form-error {
    color: #ff9dbf;
    font-size: 13px;
}

.profile-data {
    display: grid;
    gap: 14px;
    margin: 24px 0;
}

.profile-data div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid #383846;
}

.profile-data dt {
    color: #a7a5b5;
}

.profile-data dd {
    margin: 0;
    text-align: right;
}

.purchase-history {
    margin-top: 28px;
}

.purchase-history h2 {
    margin: 0 0 14px;
    font-size: 20px;
}

.empty-history {
    color: #a7a5b5;
    font-size: 14px;
}

.purchase-card {
    margin-top: 10px;
    padding: 14px 16px;
    background: #11111a;
    border: 1px solid #383846;
    border-radius: 9px;
}

.purchase-card header {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    color: #71e2ff;
    font-size: 13px;
}

.purchase-card ul {
    display: grid;
    gap: 5px;
    margin: 12px 0 0;
    padding-left: 18px;
    color: #cbc9d7;
    font-size: 13px;
}

button {
    margin-top: 12px;
    padding: 11px 16px;
    color: #17111a;
    background: #71e2ff;
    border: 0;
    border-radius: 7px;
    cursor: pointer;
    font-weight: 700;
}

button:disabled {
    cursor: wait;
    opacity: 0.65;
}

.logout-button {
    margin-top: 24px;
}

@media (max-width: 560px) {
    .account-page {
        padding: 24px 14px;
    }

    .account-panel {
        padding: 24px 18px;
    }

    .login-form {
        grid-template-columns: minmax(0, 1fr);
    }

    .login-form .form-error,
    .login-form > button {
        grid-column: auto;
    }

    .profile-data div,
    .purchase-card header {
        flex-direction: column;
        gap: 4px;
    }
}
</style>
