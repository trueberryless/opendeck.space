import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { describe, expect, it, vi } from 'vitest'
import { ACCENT_PRESETS } from '~/composables/useAccent'
import { isScopeError } from '~/composables/useReauth'
import { canNotify, requestNotificationPermission, showNotification } from '~/utils/notifications'
import { inSetup } from '../support/nuxt'
import { oauth } from '../support/oauth'
import { stubNavigator } from '../support/navigator'
import { signIn } from '../support/session'
import '../support/reset'

const toast = vi.hoisted(() => ({ add: vi.fn() }))
mockNuxtImport('useToast', () => () => toast)

describe('useSpacesSupport', () => {
  it('caches the answer of the pds', async () => {
    const airspace = signIn()
    const { ensure, supported } = useSpacesSupport()
    expect(await ensure()).toBe(true)
    expect(await ensure()).toBe(true)
    expect(supported.value).toBe(true)
    expect(airspace.vault.supported).toHaveBeenCalledTimes(1)
  })

  it('is unsupported without a session or when the check fails', async () => {
    expect(await useSpacesSupport().ensure()).toBe(false)
    const airspace = signIn()
    airspace.vault.supported.mockRejectedValue(new Error('x'))
    expect(await useSpacesSupport().ensure()).toBe(false)
  })
})

describe('useLocale', () => {
  it('lists locales and switches the interface language', async () => {
    const { current, dir, setLocale, applyLocale, locales } = await inSetup(() => useLocale())
    expect(locales).toHaveLength(40)
    expect(current.value).toBe('en')
    await applyLocale('ar')
    expect(current.value).toBe('ar')
    expect(dir.value).toBe('rtl')
    setLocale('xx')
    await applyLocale('xx')
    await applyLocale('en')
    expect(current.value).toBe('en')
  })

  it('saves the language to the profile when signed in', async () => {
    const airspace = signIn()
    useHydrated().value = true
    const { setLocale, applyLocale } = await inSetup(() => useLocale())
    setLocale('de')
    await vi.waitFor(() =>
      expect(airspace.profile.put).toHaveBeenCalledWith(expect.objectContaining({ uiLanguage: 'de' })),
    )
    await applyLocale('en')
  })
})

describe('useShareLink', () => {
  it('copies a link and confirms with a toast', async () => {
    const writeText = vi.fn(async () => undefined)
    stubNavigator({ clipboard: { writeText } })
    const { copy } = await inSetup(() => useShareLink())
    await copy('https://x')
    expect(writeText).toHaveBeenCalledWith('https://x')
    expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ color: 'success' }))
  })

  it('shows the link when copying fails', async () => {
    stubNavigator({ clipboard: { writeText: vi.fn(async () => Promise.reject(new Error('no'))) } })
    const { copy } = await inSetup(() => useShareLink())
    await copy('https://y')
    expect(toast.add).toHaveBeenCalledWith({ title: 'https://y', color: 'neutral' })
  })

  it('uses the share sheet and falls back to copying', async () => {
    const share = vi.fn(async () => undefined)
    const writeText = vi.fn(async () => undefined)
    stubNavigator({ share, clipboard: { writeText } })
    const { share: doShare, canShare } = await inSetup(() => useShareLink())
    expect(canShare.value).toBe(true)
    await doShare('https://z', 'Z')
    expect(share).toHaveBeenCalledWith({ url: 'https://z', title: 'Z' })
    share.mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'AbortError' }))
    await doShare('https://z', 'Z')
    expect(writeText).not.toHaveBeenCalled()
    share.mockRejectedValueOnce(new Error('fail'))
    await doShare('https://z', 'Z')
    expect(writeText).toHaveBeenCalledWith('https://z')
  })
})

describe('useReauth', () => {
  it('detects scope errors', () => {
    expect(isScopeError(new Error('missing scope'))).toBe(true)
    expect(isScopeError('bad scope')).toBe(true)
    expect(isScopeError(new Error('other'))).toBe(false)
  })

  it('offers to sign in again for scope errors and shows other errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { report } = await inSetup(() => useReauth())
    report(new Error('token scope missing'), 'Failed')
    expect(toast.add).toHaveBeenLastCalledWith(
      expect.objectContaining({
        color: 'warning',
        actions: [expect.objectContaining({ onClick: expect.any(Function) })],
      }),
    )
    signIn()
    history.replaceState(null, '', '/together?x=1#h')
    const [action] = toast.add.mock.lastCall![0].actions
    action.onClick()
    await vi.waitFor(() => expect(oauth.signIn).toHaveBeenCalledWith('me.test'))
    expect(sessionStorage.getItem('opendeck-signin-redirect')).toBe('/together?x=1#h')
    report(new Error('boom'), 'Failed')
    expect(toast.add).toHaveBeenLastCalledWith({ title: 'Failed', description: 'boom', color: 'error' })
  })
})

describe('useInstallApp', () => {
  function offerPrompt(outcome: 'accepted' | 'dismissed' = 'accepted') {
    const event = Object.assign(new Event('beforeinstallprompt'), {
      prompt: vi.fn(async () => undefined),
      userChoice: Promise.resolve({ outcome }),
    })
    useInstallPrompt().value = event
    return event
  }

  it('offers manual steps on iOS and hides the banner once dismissed', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')
    const install = await inSetup(() => useInstallApp())
    expect(install.needsIosSteps.value).toBe(true)
    expect(install.available.value).toBe(true)
    expect(install.showBanner.value).toBe(true)
    install.dismiss()
    expect(install.showBanner.value).toBe(false)
    expect(localStorage.getItem('opendeck-install-dismissed')).toBeTruthy()
    expect(await install.install()).toBe(false)
  })

  it('detects an iPad that reports itself as a Mac', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)')
    vi.spyOn(navigator, 'maxTouchPoints', 'get').mockReturnValue(5)
    expect((await inSetup(() => useInstallApp())).needsIosSteps.value).toBe(true)
  })

  it('prompts through the browser once and reports the outcome', async () => {
    const accepted = offerPrompt('accepted')
    const install = await inSetup(() => useInstallApp())
    expect(install.canPrompt.value).toBe(true)
    expect(install.installed.value).toBe(false)
    expect(await install.install()).toBe(true)
    expect(accepted.prompt).toHaveBeenCalledOnce()
    expect(install.canPrompt.value).toBe(false)
    expect(await install.install()).toBe(false)

    offerPrompt('dismissed')
    expect(await install.install()).toBe(false)
  })

  it('reports an installed app and offers nothing', async () => {
    offerPrompt()
    useState('opendeck-install-done').value = true
    const install = await inSetup(() => useInstallApp())
    expect(install.installed.value).toBe(true)
    expect(install.available.value).toBe(false)
  })

  it('treats a standalone display mode as installed', async () => {
    offerPrompt()
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
    const install = await inSetup(() => useInstallApp())
    expect(install.installed.value).toBe(true)
  })

  it('treats a recently dismissed prompt as dismissed and an old one as expired', async () => {
    offerPrompt()
    localStorage.setItem('opendeck-install-dismissed', String(Date.now()))
    expect((await inSetup(() => useInstallApp())).showBanner.value).toBe(false)
    clearNuxtState()
    offerPrompt()
    localStorage.setItem('opendeck-install-dismissed', String(Date.now() - 30 * 24 * 60 * 60 * 1000))
    expect((await inSetup(() => useInstallApp())).showBanner.value).toBe(true)
  })

  it('shows the banner when storage is unavailable and survives failed writes', async () => {
    offerPrompt()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const install = await inSetup(() => useInstallApp())
    expect(install.showBanner.value).toBe(true)
    install.dismiss()
    expect(install.showBanner.value).toBe(false)
  })
})

describe('notifications', () => {
  it('cannot notify without permission', async () => {
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'denied', requestPermission: vi.fn() }))
    expect(canNotify()).toBe(false)
    expect(await requestNotificationPermission()).toBe(false)
    await showNotification('x')
  })

  it('requests permission when undecided', async () => {
    const requestPermission = vi.fn(async () => 'granted')
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'default', requestPermission }))
    expect(await requestNotificationPermission()).toBe(true)
    requestPermission.mockRejectedValueOnce(new Error('x'))
    expect(await requestNotificationPermission()).toBe(false)
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'granted' }))
    expect(await requestNotificationPermission()).toBe(true)
  })

  it('shows through the service worker registration when there is one', async () => {
    const showNotificationSpy = vi.fn(async () => undefined)
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'granted' }))
    stubNavigator({ serviceWorker: { getRegistration: async () => ({ showNotification: showNotificationSpy }) } })
    await showNotification('Hello', { body: 'b' })
    expect(showNotificationSpy).toHaveBeenCalledWith(
      'Hello',
      expect.objectContaining({ body: 'b', icon: '/pwa-192x192.png' }),
    )
  })

  it('falls back to a page notification and logs failures', async () => {
    const instance = { addEventListener: vi.fn(), close: vi.fn() }
    const Ctor = vi.fn(function () {
      return instance
    })
    vi.stubGlobal('Notification', Object.assign(Ctor, { permission: 'granted' }))
    stubNavigator({ serviceWorker: { getRegistration: async () => undefined } })
    await showNotification('Hello')
    expect(Ctor).toHaveBeenCalledWith('Hello', expect.any(Object))
    const onClick = instance.addEventListener.mock.calls[0]![1] as () => void
    vi.spyOn(window, 'focus').mockImplementation(() => undefined)
    onClick()
    expect(instance.close).toHaveBeenCalled()

    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    stubNavigator({ serviceWorker: { getRegistration: async () => Promise.reject(new Error('x')) } })
    await showNotification('Hello')
    expect(console.error).toHaveBeenCalled()
  })
})

describe('useAccent', () => {
  it('applies the accessible variants and remembers the choice', async () => {
    const { accent, setAccent } = await inSetup(() => useAccent())
    setAccent(ACCENT_PRESETS[1].value)
    expect(accent.value).toBe(ACCENT_PRESETS[1].value)
    expect(localStorage.getItem('opendeck-accent')).toBe(ACCENT_PRESETS[1].value)
    const style = document.documentElement.style
    expect(style.getPropertyValue('--accent-light')).toMatch(/^#[0-9a-f]{6}$/)
    expect(style.getPropertyValue('--accent-dark')).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('previews a color without keeping it and goes back to the chosen one', async () => {
    const { accent, previewAccent, setAccent } = await inSetup(() => useAccent())
    const style = document.documentElement.style
    setAccent('#3b82f6')
    const chosen = style.getPropertyValue('--accent-light')
    previewAccent('#f43f5e')
    expect(style.getPropertyValue('--accent-light')).not.toBe(chosen)
    expect(accent.value).toBe('#3b82f6')
    expect(localStorage.getItem('opendeck-accent')).toBe('#3b82f6')
    previewAccent(null)
    expect(style.getPropertyValue('--accent-light')).toBe(chosen)
  })

  it('does not persist when asked not to and ignores invalid colors', async () => {
    const { setAccent } = await inSetup(() => useAccent())
    const style = document.documentElement.style
    style.removeProperty('--accent-light')
    setAccent('#10b981', false)
    expect(localStorage.getItem('opendeck-accent')).toBeNull()
    const applied = style.getPropertyValue('--accent-light')
    setAccent('not-a-color', false)
    expect(style.getPropertyValue('--accent-light')).toBe(applied)
  })

  it('restores the stored accent and falls back to the current one', async () => {
    localStorage.setItem('opendeck-accent', '#f43f5e')
    const { accent, restoreAccent } = await inSetup(() => useAccent())
    restoreAccent()
    expect(accent.value).toBe('#f43f5e')
    localStorage.removeItem('opendeck-accent')
    restoreAccent()
    expect(accent.value).toBe('#f43f5e')
  })

  it('survives unavailable storage', async () => {
    const { accent, setAccent, restoreAccent } = await inSetup(() => useAccent())
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    setAccent('#06b6d4')
    restoreAccent()
    expect(accent.value).toBe('#06b6d4')
  })
})
