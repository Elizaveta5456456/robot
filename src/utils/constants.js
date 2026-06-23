export const CAR_MODELS = [
  { id: '1', label: 'Порш' },
  { id: '2', label: 'Внедорожник' },
  { id: '3', label: 'Джимник' },
  { id: '4', label: 'Купе' },
  { id: '5', label: 'Спорткар' },
]

const LEGACY_CAR_MODELS = {
  sedan: '1',
  suv: '2',
  robot: '3',
  truck: '4',
  sport: '5',
}

export const EMAIL_PROVIDERS = [
  { id: 'gmail', label: 'Gmail', icon: '📧' },
  { id: 'outlook', label: 'Outlook', icon: '📬' },
  { id: 'yandex', label: 'Yandex Mail', icon: '✉️' },
]

export const CRM_PROVIDERS = [
  { id: 'bitrix24', label: 'Bitrix24', icon: '🔗' },
  { id: 'amo', label: 'amoCRM', icon: '📊' },
  { id: 'hubspot', label: 'HubSpot', icon: '🎯' },
]

export const TASK_THRESHOLDS = {
  yellow: 3,
  red: 7,
}

export const DEFAULT_SETTINGS = {
  carModel: '1',
  customColor: '',
  soundEnabled: true,
  email: { enabled: false, provider: 'gmail', apiKey: '' },
  crm: { enabled: false, provider: 'bitrix24', webhookUrl: '' },
  demoMode: false,
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem('robot-car-settings')
    if (raw) {
      const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
      const validIds = CAR_MODELS.map((m) => m.id)
      if (!validIds.includes(parsed.carModel)) {
        parsed.carModel = LEGACY_CAR_MODELS[parsed.carModel] ?? '1'
      }
      return parsed
    }
  } catch {}
  return { ...DEFAULT_SETTINGS }
}

export function saveSettings(settings) {
  localStorage.setItem('robot-car-settings', JSON.stringify(settings))
}

export function getCarStatus(pendingCount) {
  if (pendingCount === 0) return 'green'
  if (pendingCount >= TASK_THRESHOLDS.red) return 'red'
  if (pendingCount >= TASK_THRESHOLDS.yellow) return 'yellow'
  return 'yellow'
}

export function getCarScale(pendingCount) {
  const base = 1
  const increment = 0.08
  const max = 2.2
  return Math.min(base + pendingCount * increment, max)
}

export function getStatusColor(status, customColor) {
  if (customColor) return customColor
  switch (status) {
    case 'green':
      return '#22c55e'
    case 'yellow':
      return '#eab308'
    case 'red':
      return '#ef4444'
    default:
      return '#38bdf8'
  }
}
