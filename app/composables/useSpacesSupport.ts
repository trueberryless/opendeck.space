import type { OpenDeckAirspace } from '~/composables/useAirspace'

const VAULT_POLICY = { type: 'personal' } as const

const vaultsReady = new WeakMap<OpenDeckAirspace, Promise<void>>()

export function useSpacesSupport() {
  const supported = useState<boolean | null>('opendeck-pds-spaces', () => null)

  async function ensure(): Promise<boolean> {
    if (supported.value !== null) return supported.value
    const airspace = useAirspace()
    if (!airspace) return false
    try {
      supported.value = await airspace.vault.supported()
    } catch {
      supported.value = false
    }
    return supported.value
  }

  function ensureVault(): Promise<void> {
    const airspace = requireAirspace()
    let ready = vaultsReady.get(airspace)
    if (!ready) {
      ready = createVault(airspace)
      vaultsReady.set(airspace, ready)
    }
    return ready
  }

  return { supported, ensure, ensureVault }
}

async function createVault(airspace: OpenDeckAirspace): Promise<void> {
  try {
    await airspace.vault.manage.ensure({ policy: VAULT_POLICY })
  } catch (err) {
    vaultsReady.delete(airspace)
    throw err
  }
}
