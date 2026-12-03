import Vue from 'vue'
import { shallowMount } from '@vue/test-utils'
import MixinTester from '@/mixin-tester.vue'
import { FilingStatus } from '@/enums'
import { createPinia, setActivePinia } from 'pinia'

setActivePinia(createPinia())

describe('Common Mixin', () => {
  let vm: any

  beforeAll(async () => {
    // mount the component and wait for everything to stabilize
    // (this can be any component since we are not really using it,
    // but the component must import the subject mixin)
    const wrapper = shallowMount(MixinTester)
    vm = wrapper.vm
    await Vue.nextTick()
  })

  it('returns correct values for omitProps()', () => {
    const baseObj = {
      nested: {
        prop1: 'true',
        prop2: 123,
        prop3: []
      }
    }

    // verify no omitted props in nested object
    expect(vm.omitProps(baseObj, [], [])).toStrictEqual(baseObj)

    // verify that second param isn't used
    expect(vm.omitProps(baseObj, ['not_used'], [])).toStrictEqual(baseObj)

    // verify some omitted props in nested object
    expect(vm.omitProps(baseObj, [], ['prop1', 'prop2'])).toStrictEqual({ nested: { prop3: [] } })
  })

  it('returns correct values for isSame()', () => {
    const objA = {
      prop1: 'true',
      prop2: 123
    }
    const objB = {
      prop1: 'false',
      prop2: 123
    }
    const objC = {
      prop1: 'true',
      prop2: 456
    }
    const objD = {
      prop1: 'true',
      prop2: 123,
      prop3: []
    }
    const objE = {
      prop3: []
    }

    // verify normal object comparisons
    expect(vm.isSame(objA, objA)).toBe(true)
    expect(vm.isSame(objA, objB)).toBe(false)
    expect(vm.isSame(objA, objC)).toBe(false)
    expect(vm.isSame(objA, objD)).toBe(false)
    expect(vm.isSame(objA, objE)).toBe(false)

    // verify object comparisons with omitted property
    expect(vm.isSame(objA, objB, ['prop1'])).toBe(true)
    expect(vm.isSame(objA, objC, ['prop2'])).toBe(true)
    expect(vm.isSame(objA, objD, ['prop3'])).toBe(true)
  })

  it('navigates to dashboard only when a resumed filing is not a draft', () => {
    const spy = vi.spyOn(vm, 'navigateToBusinessDashboard').mockImplementation(() => {})

    expect(vm.navigateToDashboardIfNotDraft({ header: { status: FilingStatus.DRAFT } })).toBe(false)
    expect(vm.navigateToDashboardIfNotDraft(null)).toBe(false)
    expect(spy).not.toHaveBeenCalled()

    expect(vm.navigateToDashboardIfNotDraft({ header: { status: FilingStatus.PENDING } })).toBe(true)
    expect(spy).toHaveBeenCalledTimes(1)

    spy.mockRestore()
  })

  describe('navigateToPayment()', () => {
    const { location } = window
    let wrapper: any
    let replace: any

    beforeEach(() => {
      delete window.location
      window.location = { assign: vi.fn() } as any
      replace = vi.fn().mockResolvedValue(undefined)
      wrapper = shallowMount(MixinTester, {
        mocks: {
          $route: { query: { filingId: '0', arFilingYear: '2025' } },
          $router: { replace }
        }
      })
    })

    afterEach(() => {
      wrapper.destroy()
      window.location = location
    })

    it('puts the filing id in the URL before going to Pay', async () => {
      await wrapper.vm.navigateToPayment('https://pay.url/', 123)

      expect(replace).toHaveBeenCalledWith({ query: { filingId: '123', arFilingYear: '2025' } })
      expect(window.location.assign).toHaveBeenCalledWith(expect.stringContaining('https://pay.url/'))
    })

    it('goes to dashboard when the page is restored from the back-forward cache', async () => {
      const spy = vi.spyOn(wrapper.vm, 'navigateToBusinessDashboard').mockImplementation(() => {})
      await wrapper.vm.navigateToPayment('https://pay.url/', 123)

      // a normal page show does nothing
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }))
      expect(spy).not.toHaveBeenCalled()

      await wrapper.vm.navigateToPayment('https://pay.url/', 123)
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
      expect(spy).toHaveBeenCalledTimes(1)
    })
  })
})
