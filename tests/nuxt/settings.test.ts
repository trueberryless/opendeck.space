import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { h, nextTick, type Component } from 'vue'
import AccentField from '~/components/AccentField.vue'
import AccentPicker from '~/components/AccentPicker.vue'
import SettingsRow from '~/components/SettingsRow.vue'
import ThemePicker from '~/components/ThemePicker.vue'
import SettingsAccount from '~/components/settings/Account.vue'
import SettingsAppearance from '~/components/settings/Appearance.vue'
import SettingsGeneral from '~/components/settings/General.vue'
import SettingsProfile from '~/components/settings/Profile.vue'
import SettingsStudying from '~/components/settings/Studying.vue'
import { _markAuthReady } from '~/composables/useAirspace'
import SettingsPage from '~/pages/settings/index.vue'
import { hexToPoint, pointToHex } from '~/utils/color'
import { inSetup } from '../support/nuxt'
import { signIn } from '../support/session'
import '../support/reset'

describe('settings page', () => {
  it('switches tabs through the query, by click and by keyboard', async () => {
    signIn()
    _markAuthReady()
    const wrapper = await mountSuspended(SettingsPage, { route: '/settings' })
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((tab) => tab.text())).toEqual(['General', 'Studying', 'Appearance', 'Profile', 'Account'])
    expect(wrapper.find('[role="tabpanel"]').attributes('aria-labelledby')).toBe('settings-tab-general')

    await tabs[2]!.trigger('click')
    await vi.waitFor(() => expect(useRoute().query.tab).toBe('appearance'))
    await vi.waitFor(() => expect(wrapper.find('[role="tabpanel"]').text()).toContain('Accent color'))

    const list = wrapper.find('[role="tablist"]')
    await list.trigger('keydown', { key: 'ArrowRight' })
    await vi.waitFor(() => expect(useRoute().query.tab).toBe('profile'))
    await list.trigger('keydown', { key: 'Home' })
    await vi.waitFor(() => expect(useRoute().query.tab).toBeUndefined())
    await list.trigger('keydown', { key: 'ArrowUp' })
    await vi.waitFor(() => expect(useRoute().query.tab).toBe('account'))
    await list.trigger('keydown', { key: 'a' })
    expect(useRoute().query.tab).toBe('account')
  })

  it('follows the reading direction with the arrow keys', async () => {
    signIn()
    _markAuthReady()
    const { applyLocale } = await inSetup(() => useLocale())
    await applyLocale('ar')
    onTestFinished(() => applyLocale('en'))
    const wrapper = await mountSuspended(SettingsPage, { route: '/settings' })
    await wrapper.find('[role="tablist"]').trigger('keydown', { key: 'ArrowLeft' })
    await vi.waitFor(() => expect(useRoute().query.tab).toBe('studying'))
  })
})

describe('settings panels', () => {
  it('show every setting', async () => {
    signIn()
    const text = async (panel: Component) => (await mountSuspended(panel)).text()
    const general = await text(SettingsGeneral)
    for (const title of ['Language', 'Notifications', 'Keyboard']) expect(general).toContain(title)
    expect(await text(SettingsStudying)).toContain('Limit new cards per day')
    const profile = await text(SettingsProfile)
    for (const title of ['Privacy', 'Progress and tiers', 'Motivation boxes']) expect(profile).toContain(title)
    const account = await text(SettingsAccount)
    for (const title of ['Sign out', 'Danger zone', 'About']) expect(account).toContain(title)
  })

  it('saves the accent color to the profile once it is chosen', async () => {
    const airspace = signIn()
    const wrapper = await mountSuspended(SettingsAppearance)
    await wrapper.find('button[aria-label="Rose"]').trigger('click')
    expect(useAccent().accent.value).toBe('#f43f5e')
    await vi.waitFor(() =>
      expect(airspace.profile.put).toHaveBeenCalledWith(expect.objectContaining({ accentColor: '#f43f5e' })),
    )
  })
})

describe('SettingsRow', () => {
  it('labels its switch with the title', async () => {
    const wrapper = await mountSuspended(SettingsRow, { props: { modelValue: true, title: 'Break reminders' } })
    const id = wrapper.find('[role="switch"]').attributes('id')
    expect(wrapper.find(`label[for="${id}"]`).text()).toBe('Break reminders')
  })

  it('puts a custom control in place of the switch and names it after the title', async () => {
    const wrapper = await mountSuspended(SettingsRow, {
      props: { title: 'Speed' },
      slots: { control: ({ labelId }: { labelId: string }) => h('button', { 'aria-labelledby': labelId }, 'Go') },
    })
    expect(wrapper.find('[role="switch"]').exists()).toBe(false)
    const id = wrapper.find('button').attributes('aria-labelledby')
    expect(wrapper.find(`[id="${id}"]`).text()).toBe('Speed')
  })
})

describe('ThemePicker', () => {
  it('previews each theme and switches the theme of this device', async () => {
    const wrapper = await mountSuspended(ThemePicker)
    const radios = wrapper.findAll('input[type="radio"]')
    expect(radios.map((radio) => radio.attributes('aria-label'))).toEqual(['System', 'Light', 'Dark'])
    expect(wrapper.find('.theme-preview-system').findAll('.tp')).toHaveLength(2)

    await radios[2]!.setValue(true)
    expect(useColorMode().preference).toBe('dark')
    await radios[0]!.setValue(true)
    expect(useColorMode().preference).toBe('system')
  })
})

describe('AccentField', () => {
  function stubRect(element: Element) {
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
      bottom: 80,
      height: 80,
      left: 0,
      right: 240,
      top: 0,
      width: 240,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
  }

  function pointer(type: string, x: number, y: number, pointerType = 'mouse') {
    return Object.assign(new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y }), {
      pointerId: 1,
      pointerType,
    })
  }

  it('shows the color as a slider with a readable value', async () => {
    const wrapper = await mountSuspended(AccentField, { props: { modelValue: '#3b82f6' } })
    const handle = wrapper.find('[role="slider"]')
    expect(handle.attributes('aria-label')).toBe('Hue and intensity')
    expect(handle.attributes('aria-valuenow')).toBe('260')
    expect(handle.attributes('aria-valuetext')).toMatch(/^Hue 260°, intensity \d+%$/)
    expect(wrapper.findAll('.accent-dot')).toHaveLength(24 * 7)
  })

  it('previews while dragging and saves the color when let go', async () => {
    const wrapper = await mountSuspended(AccentField, { props: { modelValue: '#3b82f6' } })
    const field = wrapper.find('.accent-field').element as HTMLElement
    stubRect(field)
    field.setPointerCapture = vi.fn()

    field.dispatchEvent(pointer('pointerdown', 120, 5))
    field.dispatchEvent(pointer('pointermove', 60, 5))
    await nextTick()
    expect(field.classList.contains('accent-field-dragging')).toBe(true)
    expect(field.style.getPropertyValue('--px')).toBe('5.5')
    const previews = wrapper.emitted('preview')!
    expect(previews.at(-1)).toEqual([pointToHex({ hue: 90, intensity: 1 })])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    field.dispatchEvent(pointer('pointerup', 60, 5))
    expect(wrapper.emitted('update:modelValue')).toEqual([[pointToHex({ hue: 90, intensity: 1 })]])
    field.dispatchEvent(new Event('pointerleave'))
    expect(field.style.getPropertyValue('--px')).toBe('-100')
  })

  it('ignores other buttons and does not magnify under a finger', async () => {
    const wrapper = await mountSuspended(AccentField, { props: { modelValue: '#3b82f6' } })
    const field = wrapper.find('.accent-field').element as HTMLElement
    stubRect(field)
    field.dispatchEvent(Object.assign(new MouseEvent('pointerdown', { bubbles: true, button: 2 }), { pointerId: 1 }))
    field.dispatchEvent(pointer('pointermove', 60, 5, 'touch'))
    field.dispatchEvent(pointer('pointerup', 60, 5))
    expect(wrapper.emitted('preview')).toBeUndefined()
    expect(field.style.getPropertyValue('--px')).toBe('')
  })

  it('moves with the arrow keys and saves after a short pause', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const wrapper = await mountSuspended(AccentField, { props: { modelValue: '#3b82f6' } })
      const handle = wrapper.find('[role="slider"]')
      const start = hexToPoint('#3b82f6')!
      await handle.trigger('keydown', { key: 'ArrowRight' })
      await handle.trigger('keydown', { key: 'ArrowRight', shiftKey: true })
      await handle.trigger('keydown', { key: 'ArrowDown' })
      await handle.trigger('keydown', { key: 'Tab' })
      expect(handle.attributes('aria-valuenow')).toBe(String(Math.round((start.hue + 35) % 360)))
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      await vi.advanceTimersByTimeAsync(500)
      const saved = wrapper.emitted('update:modelValue')!
      expect(saved).toHaveLength(1)
      expect(saved[0]).toEqual([pointToHex({ hue: (start.hue + 35) % 360, intensity: start.intensity - 0.05 })])
    } finally {
      vi.useRealTimers()
    }
  })

  it('jumps to the ends with Home and End and saves on blur', async () => {
    const wrapper = await mountSuspended(AccentField, { props: { modelValue: '#3b82f6' } })
    const handle = wrapper.find('[role="slider"]')
    await handle.trigger('keydown', { key: 'End' })
    await handle.trigger('keydown', { key: 'ArrowLeft' })
    await handle.trigger('keydown', { key: 'ArrowUp' })
    await handle.trigger('keydown', { key: 'Home' })
    await handle.trigger('blur')
    const hue = (hexToPoint('#3b82f6')!.hue - 5 + 360) % 360
    expect(wrapper.emitted('update:modelValue')).toEqual([[pointToHex({ hue, intensity: 1 })]])
  })
})

describe('AccentPicker', () => {
  it('picks a preset and marks it as chosen', async () => {
    const wrapper = await mountSuspended(AccentPicker, { props: { modelValue: '#3b82f6' } })
    const rose = wrapper.find('button[aria-label="Rose"]')
    expect(wrapper.find('button[aria-label="Blue"]').attributes('aria-pressed')).toBe('true')
    await rose.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['#f43f5e']])
  })

  it('accepts a typed hex code and restores the field when it is invalid', async () => {
    const wrapper = await mountSuspended(AccentPicker, { props: { modelValue: '#3b82f6' } })
    const input = wrapper.find('input[aria-label="Hex code"]')
    await input.trigger('focus')
    await input.setValue('ABC')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['#aabbcc']])

    await input.trigger('focus')
    await input.setValue('nope')
    await input.trigger('blur')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect((input.element as HTMLInputElement).value).toBe('#aabbcc')
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it('takes a color from the system picker', async () => {
    const wrapper = await mountSuspended(AccentPicker, { props: { modelValue: '#3b82f6' } })
    const native = wrapper.find('input[type="color"]')
    await native.setValue('#10b981')
    await native.trigger('change')
    expect(wrapper.emitted('update:modelValue')).toEqual([['#10b981']])
  })

  it('previews the dragged color in both themes and drops the preview when it closes', async () => {
    useAccent().setAccent('#3b82f6', false)
    const style = document.documentElement.style
    const chosen = style.getPropertyValue('--accent-light')
    const wrapper = await mountSuspended(AccentPicker, { props: { modelValue: '#3b82f6' } })

    wrapper.findComponent(AccentField).vm.$emit('preview', '#f43f5e')
    await nextTick()
    expect(style.getPropertyValue('--accent-light')).not.toBe(chosen)
    const samples = wrapper.findAll('.accent-sample')
    expect(samples).toHaveLength(2)
    expect(samples[0]!.attributes('style')).toContain('--sample-contrast: #ffffff')
    expect((wrapper.find('input[aria-label="Hex code"]').element as HTMLInputElement).value).toBe('#f43f5e')

    wrapper.unmount()
    expect(style.getPropertyValue('--accent-light')).toBe(chosen)
    expect(useAccent().accent.value).toBe('#3b82f6')
  })
})
