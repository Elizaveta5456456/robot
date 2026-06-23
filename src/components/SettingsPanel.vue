<script setup>
import { ref, watch } from 'vue'
import { CAR_MODELS, EMAIL_PROVIDERS, CRM_PROVIDERS } from '../utils/constants.js'
import { getCarImageCandidates } from '../utils/carAssets.js'
import AppIcon from './AppIcon.vue'

function previewSrc(modelId) {
  return getCarImageCandidates('green', modelId)[0]
}

function onPreviewError(modelId, event) {
  const candidates = getCarImageCandidates('green', modelId)
  const img = event.target
  const tried = Number(img.dataset.try ?? 0) + 1
  if (tried < candidates.length) {
    img.dataset.try = String(tried)
    img.src = candidates[tried]
  }
}

const props = defineProps({
  open: { type: Boolean, default: false },
  settings: { type: Object, required: true },
  accounts: { type: Array, default: () => [] },
  accountLoading: { type: String, default: null },
  accountMessage: { type: String, default: '' },
  isAccountConnected: { type: Function, required: true },
})

const emit = defineEmits(['close', 'save', 'connect-email', 'connect-crm', 'disconnect', 'refresh'])

const local = ref({ ...props.settings })
const bitrixWebhook = ref('')

watch(
  () => props.settings,
  (val) => {
    local.value = { ...val }
  },
  { deep: true }
)

watch(
  () => props.open,
  (val) => {
    if (val) emit('refresh')
  }
)

function save() {
  emit('save', { ...local.value })
  emit('close')
}

function accountLabel(type, provider) {
  const acc = props.accounts.find((a) => a.type === type && a.provider === provider)
  if (!acc) return null
  return acc.email || acc.domain || 'Подключено'
}
</script>

<template>
  <Transition name="modal">
    <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
      <div class="modal" role="dialog" aria-label="Настройки">
        <header class="modal-header">
          <h2 class="panel-title heading-h6-medium">
            <AppIcon src="/icons/Settings.svg" alt="" />
            Настройки
          </h2>
          <button class="close-btn" aria-label="Закрыть" @click="emit('close')">✕</button>
        </header>

        <div class="modal-body">
          <div v-if="accountMessage" class="message" :class="{ error: accountMessage.includes('Ошибка') }">
            {{ accountMessage }}
          </div>

          <section class="section">
            <h3>Внешний вид машинки</h3>
            <div class="model-grid">
              <button
                v-for="m in CAR_MODELS"
                :key="m.id"
                type="button"
                class="model-card"
                :class="{ active: local.carModel === m.id }"
                @click="local.carModel = m.id"
              >
                <img
                  :src="previewSrc(m.id)"
                  :alt="m.label"
                  class="model-preview"
                  @error="onPreviewError(m.id, $event)"
                />
                <span class="model-name">{{ m.label }}</span>
              </button>
            </div>
            <label class="field checkbox">
              <input v-model="local.soundEnabled" type="checkbox" />
              <span>Звук при новом уведомлении</span>
            </label>
          </section>

          <section class="section">
            <h3>📧 Почта</h3>
            <div v-for="p in EMAIL_PROVIDERS" :key="p.id" class="account-row">
              <div class="account-info">
                <span class="account-icon">{{ p.icon }}</span>
                <div>
                  <strong>{{ p.label }}</strong>
                  <span v-if="isAccountConnected('email', p.id)" class="connected">
                    ✓ {{ accountLabel('email', p.id) }}
                  </span>
                </div>
              </div>
              <div class="account-actions">
                <template v-if="isAccountConnected('email', p.id)">
                  <button
                    class="btn small danger"
                    :disabled="accountLoading === `email-${p.id}`"
                    @click="emit('disconnect', 'email', p.id)"
                  >
                    Отключить
                  </button>
                </template>
                <template v-else>
                  <button
                    class="btn small primary"
                    :disabled="accountLoading === `email-${p.id}`"
                    @click="emit('connect-email', p.id, 'real')"
                  >
                    Подключить
                  </button>
                </template>
              </div>
            </div>
          </section>

          <section class="section">
            <h3>🔗 CRM</h3>
            <div v-for="p in CRM_PROVIDERS" :key="p.id" class="account-row">
              <div class="account-info">
                <span class="account-icon">{{ p.icon }}</span>
                <div>
                  <strong>{{ p.label }}</strong>
                  <span v-if="isAccountConnected('crm', p.id)" class="connected">
                    ✓ {{ accountLabel('crm', p.id) }}
                  </span>
                </div>
              </div>
              <div class="account-actions">
                <template v-if="isAccountConnected('crm', p.id)">
                  <button
                    class="btn small danger"
                    :disabled="accountLoading === `crm-${p.id}`"
                    @click="emit('disconnect', 'crm', p.id)"
                  >
                    Отключить
                  </button>
                </template>
                <template v-else>
                  <button
                    class="btn small primary"
                    :disabled="accountLoading === `crm-${p.id}`"
                    @click="emit('connect-crm', p.id, '', 'real')"
                  >
                    Подключить
                  </button>
                </template>
              </div>
            </div>

            <div v-if="!isAccountConnected('crm', 'bitrix24')" class="webhook-block">
              <label class="field">
                <span>Bitrix24 Webhook URL</span>
                <input
                  v-model="bitrixWebhook"
                  type="url"
                  placeholder="https://your.bitrix24.ru/rest/1/xxx/"
                />
              </label>
              <button
                class="btn small primary"
                :disabled="!bitrixWebhook || accountLoading === 'crm-bitrix24'"
                @click="emit('connect-crm', 'bitrix24', bitrixWebhook, 'real')"
              >
                Подключить Bitrix24
              </button>
            </div>
          </section>
        </div>

        <footer class="modal-footer">
          <button class="btn secondary" @click="emit('close')">Отмена</button>
          <button class="btn primary" @click="save">Сохранить</button>
        </footer>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(6px);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.modal {
  width: min(560px, 100%);
  max-height: 90vh;
  background: var(--neutral-900);
  border: 1px solid var(--border);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--border);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  color: var(--text-muted);
  transition: background 0.2s;
}

.close-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.modal-body {
  overflow-y: auto;
  padding: 1.25rem 1.5rem;
}

.message {
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  background: rgba(34, 197, 94, 0.15);
  color: var(--green);
  font-size: 0.85rem;
  margin-bottom: 1rem;
}

.message.error {
  background: rgba(239, 68, 68, 0.15);
  color: var(--red);
}

.section {
  margin-bottom: 1.5rem;
}

.section h3 {
  font-size: 0.95rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
  color: var(--accent);
}

.section-hint {
  font-size: 0.78rem;
  color: var(--text-muted);
  margin-bottom: 0.75rem;
  line-height: 1.4;
}

.section-hint code {
  font-size: 0.72rem;
  background: var(--surface);
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
}

.model-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.model-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  padding: 0.5rem;
  border-radius: 10px;
  border: 2px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  font-size: 0.72rem;
  transition: border-color 0.2s, background 0.2s;
}

.model-card:hover {
  background: var(--surface-hover);
}

.model-card.active {
  border-color: var(--accent);
  color: var(--text);
  background: rgba(56, 189, 248, 0.08);
}

.model-name {
  font-weight: 600;
  text-align: center;
}

.model-preview {
  width: 72px;
  height: 44px;
  object-fit: contain;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 0.75rem;
  font-size: 0.85rem;
}

.field span {
  color: var(--text-muted);
}

.field input[type='url'],
.field select {
  padding: 0.6rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-size: 0.9rem;
}

.field input[type='color'] {
  width: 60px;
  height: 36px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.field.checkbox {
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.field.checkbox input {
  width: 18px;
  height: 18px;
  accent-color: var(--accent);
}

.account-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  background: var(--surface);
  border-radius: 10px;
  border: 1px solid var(--border);
}

.account-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.account-icon {
  font-size: 1.5rem;
}

.account-info strong {
  display: block;
  font-size: 0.9rem;
}

.connected {
  font-size: 0.75rem;
  color: var(--green);
}

.account-actions {
  display: flex;
  gap: 0.4rem;
  flex-shrink: 0;
}

.webhook-block {
  margin-top: 0.75rem;
  padding: 0.75rem;
  background: var(--surface);
  border-radius: 10px;
  border: 1px dashed var(--border);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid var(--border);
}

.btn {
  padding: 0.6rem 1.25rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.9rem;
  transition: filter 0.2s, transform 0.15s;
}

.btn.small {
  padding: 0.4rem 0.75rem;
  font-size: 0.78rem;
}

.btn:active {
  transform: scale(0.98);
}

.btn.primary {
  background: var(--accent);
  color: #0f172a;
}

.btn.secondary {
  background: var(--surface-hover);
  color: var(--text);
}

.btn.danger {
  background: rgba(239, 68, 68, 0.2);
  color: var(--red);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
