import Vue from 'vue'
import { shallowMount } from '@vue/test-utils'
import MixinTester from '@/mixin-tester.vue'
import { FilingStatus } from '@/enums'
import flushPromises from 'flush-promises'
import { FilingTypes } from '@bcrs-shared-components/enums'
import { useBusinessStore, useConfigurationStore } from '@/stores'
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

  describe('verifyResumedFiling()', () => {
    const filing = (status: string) => ({
      header: { name: FilingTypes.ANNUAL_REPORT, status },
      business: { identifier: 'CP1234567', legalName: 'My Business' }
    })

    beforeEach(() => {
      const businessStore = useBusinessStore()
      businessStore.setIdentifier('CP1234567')
      businessStore.setLegalName('My Business')
    })

    it('returns false for a draft of this business', () => {
      const spy = vi.spyOn(vm, 'navigateToBusinessDashboard').mockImplementation(() => {})
      expect(vm.verifyResumedFiling(filing(FilingStatus.DRAFT), FilingTypes.ANNUAL_REPORT)).toBe(false)
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    })

    it('goes to dashboard when the filing is no longer a draft', () => {
      const spy = vi.spyOn(vm, 'navigateToBusinessDashboard').mockImplementation(() => {})
      expect(vm.verifyResumedFiling(filing(FilingStatus.PENDING), FilingTypes.ANNUAL_REPORT)).toBe(true)
      expect(spy).toHaveBeenCalledTimes(1)
      spy.mockRestore()
    })

    it('throws on missing or invalid data', () => {
      expect(() => vm.verifyResumedFiling(null, FilingTypes.ANNUAL_REPORT)).toThrow('Missing filing')
      expect(() => vm.verifyResumedFiling({ business: {} }, FilingTypes.ANNUAL_REPORT)).toThrow('Missing header')
      expect(() => vm.verifyResumedFiling({ header: {} }, FilingTypes.ANNUAL_REPORT)).toThrow('Missing business')
      expect(() => vm.verifyResumedFiling(filing(FilingStatus.DRAFT), FilingTypes.CHANGE_OF_ADDRESS))
        .toThrow('Invalid filing type')
      expect(() => vm.verifyResumedFiling({ ...filing(FilingStatus.DRAFT), business: { identifier: 'BC0000000' } },
        FilingTypes.ANNUAL_REPORT)).toThrow('Invalid business identifier')
      expect(() => vm.verifyResumedFiling({ ...filing(FilingStatus.DRAFT), business: { identifier: 'CP1234567' } },
        FilingTypes.ANNUAL_REPORT)).toThrow('Invalid business legal name')
    })
  })

  describe('onClickFilePayFinish()', () => {
    afterEach(() => {
      vm.filingId = undefined
      vm.savedFiling = undefined
      vm.haveChanges = undefined
    })

    it('does nothing without a filing id', () => {
      const pay = vi.spyOn(vm, 'navigateToPayment').mockImplementation(() => {})
      const dash = vi.spyOn(vm, 'navigateToBusinessDashboard').mockImplementation(() => {})
      vm.filingId = 0
      vm.onClickFilePayFinish()
      expect(pay).not.toHaveBeenCalled()
      expect(dash).not.toHaveBeenCalled()
      pay.mockRestore()
      dash.mockRestore()
    })

    it('goes to Pay when payment action is required', () => {
      const pay = vi.spyOn(vm, 'navigateToPayment').mockImplementation(() => {})
      sessionStorage.setItem('BASE_URL', 'https://base.url/')
      useConfigurationStore().setConfiguration({ 'VUE_APP_AUTH_WEB_URL': 'https://auth-web.url/' })
      vm.filingId = 123
      vm.haveChanges = true
      vm.savedFiling = { header: { isPaymentActionRequired: true, paymentToken: 321 } }
      vm.onClickFilePayFinish()
      expect(vm.haveChanges).toBe(false)
      expect(pay).toHaveBeenCalledWith(
        'https://auth-web.url/makepayment/321/' + encodeURIComponent('https://base.url/?filing_id=123'), 123)
      pay.mockRestore()
    })

    it('goes to dashboard when no payment action is required', () => {
      const dash = vi.spyOn(vm, 'navigateToBusinessDashboard').mockImplementation(() => {})
      vm.filingId = 123
      vm.savedFiling = { header: { isPaymentActionRequired: false } }
      vm.onClickFilePayFinish()
      expect(dash).toHaveBeenCalledWith(vm.getIdentifier, 123)
      dash.mockRestore()
    })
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
      wrapper.vm.navigateToPayment('https://pay.url/', 123)
      await flushPromises()

      expect(replace).toHaveBeenCalledWith({ query: { filingId: '123', arFilingYear: '2025' } })
      expect(window.location.assign).toHaveBeenCalledWith(expect.stringContaining('https://pay.url/'))
    })

    it('goes to dashboard when the page is restored from the back-forward cache', async () => {
      const spy = vi.spyOn(wrapper.vm, 'navigateToBusinessDashboard').mockImplementation(() => {})
      wrapper.vm.navigateToPayment('https://pay.url/', 123)
      await flushPromises()

      // a normal page show does nothing
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }))
      expect(spy).not.toHaveBeenCalled()

      wrapper.vm.navigateToPayment('https://pay.url/', 123)
      await flushPromises()
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
      expect(spy).toHaveBeenCalledTimes(1)
    })
  })
})
