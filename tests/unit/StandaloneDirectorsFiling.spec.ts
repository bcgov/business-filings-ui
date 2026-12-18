/* eslint prefer-promise-reject-errors: "off" */

import Vue from 'vue'
import Vuetify from 'vuetify'
import Vuelidate from 'vuelidate'
import sinon from 'sinon'
import { createLocalVue, shallowMount, mount, Wrapper } from '@vue/test-utils'
import flushPromises from 'flush-promises'
import CodDate from '@/components/StandaloneDirectorChange/CodDate.vue'
import Directors from '@/components/common/Directors.vue'
import { Certify, TransactionalFolioNumber } from '@/components/common'
import axios from '@/axios-auth'
import { createPinia, setActivePinia } from 'pinia'
import { useBusinessStore, useConfigurationStore, useRootStore } from '@/stores'
import StandaloneDirectorsFiling from '@/views/StandaloneDirectorsFiling.vue'
import VueRouter from 'vue-router'
import mockRouter from './mockRouter'
import { BusinessConfigCp } from '@/resources/CP'
import { CorpTypeCd } from '@bcrs-shared-components/corp-type-module'
import { FilingCodes } from '@bcrs-shared-components/enums'
import * as utils from '@/utils'
import * as FeatureFlags from '@/utils/feature-flags'
import { BusinessRegistryStaffActions, PublicUserActions } from './test-data/authorizedActions'
import { BusinessServices } from '@/services'

// suppress various warnings:
// - "Unknown custom element <affix>" warnings
// - "$listeners is readonly"
// - "Avoid mutating a prop directly"
// ref: https://github.com/vuejs/vue-test-utils/issues/532
Vue.config.silent = true

Vue.use(Vuetify)
Vue.use(Vuelidate)

const vuetify = new Vuetify({})
setActivePinia(createPinia())
const businessStore = useBusinessStore()
const configurationStore = useConfigurationStore()
const rootStore = useRootStore()

// mock the entire module
// it's the only way to override any exported function
vi.mock('@/utils/feature-flags', () => {
  // we just care about this one function
  return { GetFeatureFlag: vi.fn() }
})

const sampleDirectors = [
  {
    'actions': [],
    'officer': {
      'firstName': 'Peter',
      'middleInitial': null,
      'lastName': 'Griffin'
    },
    'deliveryAddress': {
      'streetAddress': 'Peter Griffin delivery street address',
      'streetAddressAdditional': null,
      'addressCity': 'deliv address city',
      'addressCountry': 'deliv country',
      'postalCode': 'H0H0H0',
      'addressRegion': 'BC',
      'deliveryInstructions': null
    },
    'title': null,
    'appointmentDate': '2015-10-11',
    'cessationDate': null
  },
  {
    'actions': ['ceased', 'nameChanged'],
    'officer': {
      'firstName': 'Joe',
      'middleInitial': 'P',
      'lastName': 'Swanson'
    },
    'deliveryAddress': {
      'streetAddress': 'Joe Swanson delivery street address',
      'streetAddressAdditional': 'Kirkintiloch',
      'addressCity': 'Glasgow',
      'addressCountry': 'UK',
      'postalCode': 'H0H 0H0',
      'addressRegion': 'Scotland',
      'deliveryInstructions': 'go to the back'
    },
    'title': 'Treasurer',
    'appointmentDate': '2015-10-11',
    'cessationDate': '2019-07-22'
  }
]

describe('Standalone Directors Filing - Part 1A - UI - Staff User', () => {
  beforeAll(() => {
    // init store
    businessStore.setIdentifier('CP0001191')

    // set Last Filing Date and verify new Min Date
    rootStore.currentDate = '2019-07-15'
    businessStore.setFoundingDate('2018-03-01T00:00:00')
  })

  beforeEach(() => {
    rootStore.setAuthorizedActions(BusinessRegistryStaffActions)
  })

  it('renders the filing sub-components properly', () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })

    expect(wrapper.findComponent(CodDate).exists()).toBe(true)
    expect(wrapper.findComponent(Directors).exists()).toBe(true)
    expect(wrapper.findComponent(Certify).exists()).toBe(true)
    expect(wrapper.findComponent(TransactionalFolioNumber).exists()).toBe(false)

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 1B - UI - Public User', () => {
  beforeAll(() => {
    // init store
    businessStore.setIdentifier('CP0001191')

    // set Last Filing Date and verify new Min Date
    rootStore.currentDate = '2019-07-15'
    businessStore.setFoundingDate('2018-03-01T00:00:00')
  })

  beforeEach(() => {
    rootStore.setAuthorizedActions(PublicUserActions)
  })

  it('renders the filing sub-components properly', () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })

    expect(wrapper.findComponent(CodDate).exists()).toBe(true)
    expect(wrapper.findComponent(Directors).exists()).toBe(true)
    expect(wrapper.findComponent(Certify).exists()).toBe(true)
    expect(wrapper.findComponent(TransactionalFolioNumber).exists()).toBe(true)

    wrapper.destroy()
  })

  it('enables page valid flags when sub-component flags are valid', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route }, vuetify })
    const vm: any = wrapper.vm

    // set local properties
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // confirm that flags are set correctly
    expect(vm.isEditPageValid).toEqual(true)
    expect(vm.isReviewPageValid).toEqual(true)

    wrapper.destroy()
  })

  it('disables page valid flags when COD Date component is invalid', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route }, vuetify })
    const vm: any = wrapper.vm

    // set local properties
    await wrapper.setData({
      codDateValid: false,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // confirm that flags are set correctly
    expect(vm.isEditPageValid).toEqual(false)
    expect(vm.isReviewPageValid).toEqual(true)

    wrapper.destroy()
  })

  it('disables page valid flags when Directors component is invalid', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route }, vuetify })
    const vm: any = wrapper.vm

    // set local properties
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: false,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // confirm that flags are set correctly
    expect(vm.isEditPageValid).toEqual(false)
    expect(vm.isReviewPageValid).toEqual(true)

    wrapper.destroy()
  })

  it('Verify COD Certify contains correct section codes', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    businessStore.setLegalType(CorpTypeCd.COOP)
    rootStore.configObject = BusinessConfigCp
    await Vue.nextTick()

    const certify = wrapper.findComponent(Certify)
    expect(certify.exists()).toBe(true)
    expect((certify.vm as any).message).toContain('See Section 78 of the Cooperative Association Act.')
    expect((certify.vm as any).entityDisplay).toEqual('Cooperative')

    wrapper.destroy()
  })

  it('disables page valid flags when Certify component is invalid', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route }, vuetify })
    const vm: any = wrapper.vm

    // set local properties
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: false,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // confirm that flags are set correctly
    expect(vm.isEditPageValid).toEqual(true)
    expect(vm.isReviewPageValid).toEqual(false)

    wrapper.destroy()
  })

  it('disables page valid flags when TransactionalFolioNumber component is invalid', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route }, vuetify })
    const vm: any = wrapper.vm

    // set local properties
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: false
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // confirm that flags are set correctly
    expect(vm.isEditPageValid).toEqual(true)
    expect(vm.isReviewPageValid).toEqual(false)

    wrapper.destroy()
  })

  it('disables page valid flags when no filing changes were made (ie: nothing to file)', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route }, vuetify })
    const vm: any = wrapper.vm

    // set local properties
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([]) // dummy data

    // confirm that flags are set correctly
    expect(vm.isEditPageValid).toEqual(false)
    expect(vm.isReviewPageValid).toEqual(false)

    wrapper.destroy()
  })

  it('enables File & Pay button when page valid flag is true', async () => {
    rootStore.setAuthorizedActions(PublicUserActions)
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = mount(StandaloneDirectorsFiling, {
      mocks: { $route },
      stubs: {
        CodDate: true,
        Directors: true,
        Certify: true,
        Affix: true,
        SbcFeeSummary: true,
        ConfirmDialog: true,
        PaymentErrorDialog: true,
        ResumeErrorDialog: true,
        SaveErrorDialog: true
      },
      vuetify
    })

    // set local properties
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data
    await Vue.nextTick()

    // confirm that button is enabled
    expect(wrapper.find('#cod-file-pay-btn').attributes('disabled')).toBeUndefined()

    wrapper.destroy()
  })

  it('disables File & Pay button when page valid flag is false', async () => {
    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = mount(StandaloneDirectorsFiling, {
      mocks: { $route },
      stubs: {
        CodDate: true,
        Directors: true,
        Certify: true,
        Affix: true,
        SbcFeeSummary: true,
        ConfirmDialog: true,
        PaymentErrorDialog: true,
        ResumeErrorDialog: true,
        SaveErrorDialog: true
      },
      vuetify
    })

    // set local properties
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: false,
      directorFormValid: false,
      certifyFormValid: false,
      folioNumberValid: false
    })
    rootStore.setFilingData([]) // no data

    // confirm that button is disabled
    expect(wrapper.find('#cod-file-pay-btn').attributes('disabled')).toBe('disabled')

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 2A - Resuming with FAS staff payment', () => {
  beforeAll(() => {
    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })
  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'

    // mock "fetch a draft filing" endpoint
    sinon.stub(axios, 'get').withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123')
      .returns(new Promise(resolve => resolve({
        data:
        {
          filing: {
            changeOfDirectors: {
              directors: sampleDirectors
            },
            business: {
              foundingDate: '2007-04-08T00:00:00+00:00',
              identifier: 'CP0001191',
              legalName: 'Legal Name - CP0001191'
            },
            header: {
              name: 'changeOfDirectors',
              date: '2017-06-06T00:00:00+00:00',
              effectiveDate: 'Tue, 06 Jun 2017 18:49:44 GMT',
              submitter: 'cp0001191',
              status: 'DRAFT',
              certifiedBy: 'Full Name',
              email: 'no_one@never.get',
              filingId: 123,
              routingSlipNumber: '123456789',
              priority: true
            }
          }
        }
      })))
  })

  afterEach(() => {
    sinon.restore()
  })

  it('fetches a draft Standalone Directors filing with FAS staff payment', async () => {
    const $route = { query: { filingId: '123' } } // draft filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    const vm = wrapper.vm as any
    await flushPromises() // wait for draft to be fetched

    // verify that Certified By was restored
    expect(vm.certifiedBy).toBe('Full Name')
    expect(vm.isCertified).toBe(false)

    // verify that FAS data was restored
    expect(vm.staffPaymentData.option).toBe(1) // FAS
    expect(vm.staffPaymentData.routingSlipNumber).toBe('123456789')
    expect(vm.staffPaymentData.isPriority).toBe(true)

    // verify that we stored the Filing ID
    expect(+vm.filingId).toBe(123)

    wrapper.destroy()
  })

  it('updates filing data properly', async () => {
    const $route = { query: { filingId: '123' } } // draft filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    const vm = wrapper.vm as any
    await Vue.nextTick()

    // add Paid and Free changes
    // (Directors component normally emits events to call these)
    vm.onDirectorsPaidChange(true)
    vm.onDirectorsFreeChange(true)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTCDR')).toBe(true)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTFDR')).toBe(true)

    // remove Paid and Free changes
    // (Directors component normally emits events to call these)
    vm.onDirectorsPaidChange(false)
    vm.onDirectorsFreeChange(false)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTCDR')).toBe(false)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTFDR')).toBe(false)

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 2B - Resuming with BCOL staff payment', () => {
  beforeAll(() => {
    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'

    // mock "fetch a draft filing" endpoint
    sinon.stub(axios, 'get').withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123')
      .returns(new Promise(resolve => resolve({
        data:
        {
          filing: {
            changeOfDirectors: {
              directors: sampleDirectors
            },
            business: {
              foundingDate: '2007-04-08T00:00:00+00:00',
              identifier: 'CP0001191',
              legalName: 'Legal Name - CP0001191'
            },
            header: {
              name: 'changeOfDirectors',
              date: '2017-06-06T00:00:00+00:00',
              effectiveDate: 'Tue, 06 Jun 2017 18:49:44 GMT',
              submitter: 'cp0001191',
              status: 'DRAFT',
              certifiedBy: 'Full Name',
              email: 'no_one@never.get',
              filingId: 123,
              bcolAccountNumber: '123456',
              datNumber: 'C1234567',
              folioNumber: '123ABCabc',
              priority: true
            }
          }
        }
      })))
  })

  afterEach(() => {
    sinon.restore()
  })

  it('fetches a draft Standalone Directors filing with BCOL staff payment', async () => {
    const $route = { query: { filingId: '123' } } // draft filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    const vm = wrapper.vm as any
    await flushPromises() // wait for draft to be fetched

    // verify that Certified By was restored
    expect(vm.certifiedBy).toBe('Full Name')
    expect(vm.isCertified).toBe(false)

    // verify that BCOL data was restored
    expect(vm.staffPaymentData.option).toBe(2) // BCOL
    expect(vm.staffPaymentData.bcolAccountNumber).toBe('123456')
    expect(vm.staffPaymentData.datNumber).toBe('C1234567')
    expect(vm.staffPaymentData.folioNumber).toBe('123ABCabc')
    expect(vm.staffPaymentData.isPriority).toBe(true)

    // verify that we stored the Filing ID
    expect(+vm.filingId).toBe(123)

    wrapper.destroy()
  })

  it('updates filing data properly', async () => {
    const $route = { query: { filingId: '123' } } // draft filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    const vm = wrapper.vm as any
    await Vue.nextTick()

    // add Paid and Free changes
    // (Directors component normally emits events to call these)
    vm.onDirectorsPaidChange(true)
    vm.onDirectorsFreeChange(true)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTCDR')).toBe(true)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTFDR')).toBe(true)

    // remove Paid and Free changes
    // (Directors component normally emits events to call these)
    vm.onDirectorsPaidChange(false)
    vm.onDirectorsFreeChange(false)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTCDR')).toBe(false)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTFDR')).toBe(false)

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 2C - Resuming with No Fee staff payment', () => {
  beforeAll(() => {
    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'

    // mock "fetch a draft filing" endpoint
    sinon.stub(axios, 'get').withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123')
      .returns(new Promise(resolve => resolve({
        data:
        {
          filing: {
            changeOfDirectors: {
              directors: sampleDirectors
            },
            business: {
              foundingDate: '2007-04-08T00:00:00+00:00',
              identifier: 'CP0001191',
              legalName: 'Legal Name - CP0001191'
            },
            header: {
              name: 'changeOfDirectors',
              date: '2017-06-06T00:00:00+00:00',
              effectiveDate: 'Tue, 06 Jun 2017 18:49:44 GMT',
              submitter: 'cp0001191',
              status: 'DRAFT',
              certifiedBy: 'Full Name',
              email: 'no_one@never.get',
              filingId: 123,
              waiveFees: true
            }
          }
        }
      })))
  })

  afterEach(() => {
    sinon.restore()
  })

  it('fetches a draft Standalone Directors filing with No Fee staff payment', async () => {
    const $route = { query: { filingId: '123' } } // draft filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    const vm = wrapper.vm as any
    await flushPromises() // wait for draft to be fetched

    // verify that Certified By was restored
    expect(vm.certifiedBy).toBe('Full Name')
    expect(vm.isCertified).toBe(false)

    // verify that No Fee data was restored
    expect(vm.staffPaymentData.option).toBe(0) // NO_FEE
    expect(vm.staffPaymentData.isPriority).toBeFalsy()

    // verify that we stored the Filing ID
    expect(+vm.filingId).toBe(123)

    wrapper.destroy()
  })

  it('updates filing data properly', async () => {
    const $route = { query: { filingId: '123' } } // draft filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
    const vm = wrapper.vm as any
    await Vue.nextTick()

    // add Paid and Free changes
    // (Directors component normally emits events to call these)
    vm.onDirectorsPaidChange(true)
    vm.onDirectorsFreeChange(true)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTCDR')).toBe(true)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTFDR')).toBe(true)

    // remove Paid and Free changes
    // (Directors component normally emits events to call these)
    vm.onDirectorsPaidChange(false)
    vm.onDirectorsFreeChange(false)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTCDR')).toBe(false)
    expect(vm.filingData.some(el => el.filingTypeCode === 'OTFDR')).toBe(false)

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 3A - Submitting filing that needs to be paid', () => {
  const { assign } = window.location

  beforeAll(() => {
    // mock the window.location.assign function
    delete window.location
    window.location = { assign: vi.fn() } as any

    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_AUTH_WEB_URL': 'https://auth-web.url/',
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })

    // set necessary session variables
    sessionStorage.setItem('BASE_URL', 'https://base.url/')
    sessionStorage.setItem('CURRENT_ACCOUNT', '{ "id": "2288" }')
  })

  afterAll(() => {
    window.location.assign = assign
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'
    businessStore.setFoundingDate('2000-01-01T00:00:00')

    const get = sinon.stub(axios, 'get')

    // mock "fetch a draft filing" endpoint
    get.withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            'header': {
              'name': 'changeOfDirectors',
              'date': '2017-06-06T00:00:00+00:00',
              'effectiveDate': 'Tue, 06 Jun 2017 18:49:44 GMT',
              'submitter': 'cp0001191',
              'status': 'DRAFT',
              'certifiedBy': 'Full Name',
              'email': 'no_one@never.get',
              'filingId': 123
            }
          }
        }
      })))

    // mock "fetch tasks" endpoint
    get.withArgs('https://business-api.url/v2/businesses/CP0001191/tasks')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'tasks': [
            {
              'task': {
                'filing': {
                  'header': {
                    'name': 'annualReport',
                    'ARFilingYear': 2017,
                    'status': 'NEW'
                  }
                }
              },
              'enabled': true,
              'order': 1
            }
          ]
        }
      })))

    // mock "save and file" endpoint
    sinon.stub(axios, 'post').withArgs('https://business-api.url/v2/businesses/CP0001191/filings')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            header: {
              name: 'changeOfDirectors',
              date: '2017-06-06T00:00:00+00:00',
              effectiveDate: 'Tue, 06 Jun 2017 18:49:44 GMT',
              submitter: 'cp0001191',
              status: 'PENDING',
              filingId: 123,
              certifiedBy: 'Full Name',
              email: 'no_one@never.get',
              paymentToken: '321',
              isPaymentActionRequired: true
            }
          }
        }
      })))

    // mock "update and file" endpoint
    sinon.stub(axios, 'put').withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            header: {
              name: 'changeOfDirectors',
              date: '2017-06-06T00:00:00+00:00',
              effectiveDate: 'Tue, 06 Jun 2017 18:49:44 GMT',
              submitter: 'cp0001191',
              status: 'PENDING',
              filingId: 123,
              certifiedBy: 'Full Name',
              email: 'no_one@never.get',
              paymentToken: '321',
              isPaymentActionRequired: false
            }
          }
        }
      })))
  })

  afterEach(() => {
    sinon.restore()
  })

  it('saves a new filing and redirects to Pay URL when this is a new filing and the File & Pay button ' +
    'is clicked - as a COOP', async () => {
    // init store
    businessStore.setLegalType(CorpTypeCd.COOP)
    rootStore.setAuthorizedActions(PublicUserActions)

    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = mount(StandaloneDirectorsFiling, {
      mocks: { $route },
      stubs: {
        CodDate: true,
        Directors: true,
        Certify: true,
        Affix: true,
        SbcFeeSummary: true,
        ConfirmDialog: true,
        PaymentErrorDialog: true,
        ResumeErrorDialog: true,
        SaveErrorDialog: true
      },
      vuetify
    })
    const vm: any = wrapper.vm as any

    // make sure form is validated
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{ filingTypeCode: FilingCodes.DIRECTOR_CHANGE_OT,
      entityType: CorpTypeCd.COOP } as any])

    // make sure a fee is required
    await wrapper.setData({ totalFee: 100 })

    // sanity checks
    expect(vi.isMockFunction(window.location.assign)).toBe(true)
    expect(vm.isEditPageValid).toEqual(true)
    expect(vm.busySaving).toEqual(false)

    // FUTURE: verify that new filing was created

    // verify that button is enabled
    const button = wrapper.find('#cod-file-pay-btn')
    expect(button.attributes('disabled')).toBeUndefined()

    // click the File & Pay button and wait for async methods to finish
    await button.trigger('click')
    await flushPromises() // wait for save to complete and everything to update

    // verify v-tooltip text
    // FUTURE: Tool tip is outside the wrapper. Have yet to find out how to get hold of that.
    // const tooltipText = wrapper.find('#cod-file-pay-btn + span').text()
    // expect(tooltipText).toContain('Ensure all of your information is entered correctly before you File & Pay.')
    // expect(tooltipText).toContain('There is no opportunity to change information beyond this point.')

    // verify redirection
    const accountId = JSON.parse(sessionStorage.getItem('CURRENT_ACCOUNT'))?.id
    const payURL = 'https://auth-web.url/makepayment/321/' + encodeURIComponent('https://base.url/?filing_id=123')

    expect(window.location.assign).toHaveBeenCalledWith(payURL + '?accountid=' + accountId)

    wrapper.destroy()
  })

  it('saves a new filing and redirects to Pay URL when this is a new filing and the File & Pay button ' +
    'is clicked - as a BCOMP', async () => {
    // init store
    businessStore.setLegalType(CorpTypeCd.BENEFIT_COMPANY)
    rootStore.setAuthorizedActions(PublicUserActions)

    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = mount(StandaloneDirectorsFiling, {
      mocks: { $route },
      stubs: {
        Directors: true,
        Certify: true,
        Affix: true,
        SbcFeeSummary: true,
        ConfirmDialog: true,
        PaymentErrorDialog: true,
        ResumeErrorDialog: true,
        SaveErrorDialog: true
      },
      vuetify
    })
    const vm: any = wrapper.vm as any

    // make sure form is validated
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{ filingTypeCode: FilingCodes.DIRECTOR_CHANGE_BC,
      entityType: CorpTypeCd.BENEFIT_COMPANY } as any])

    // make sure a fee is required
    await wrapper.setData({ totalFee: 100 })

    // sanity checks
    expect(vi.isMockFunction(window.location.assign)).toBe(true)
    expect(vm.isEditPageValid).toEqual(true)
    expect(vm.busySaving).toEqual(false)

    // FUTURE: verify that new filing was created

    // verify that button is enabled
    const button = wrapper.find('#cod-file-pay-btn')
    expect(button.attributes('disabled')).toBeUndefined()

    // click the File & Pay button and wait for async methods to finish
    await button.trigger('click')
    await flushPromises() // wait for save to complete and everything to update

    // verify v-tooltip text
    // FUTURE: Tool tip is outside the wrapper. Have yet to find out how to get hold of that.
    // const tooltipText = wrapper.find('#cod-file-pay-btn + span').text()
    // expect(tooltipText).toContain('Ensure all of your information is entered correctly before you File & Pay.')
    // expect(tooltipText).toContain('There is no opportunity to change information beyond this point.')

    // verify redirection
    const accountId = JSON.parse(sessionStorage.getItem('CURRENT_ACCOUNT'))?.id
    const payURL = 'https://auth-web.url/makepayment/321/' + encodeURIComponent('https://base.url/?filing_id=123')

    expect(window.location.assign).toHaveBeenCalledWith(payURL + '?accountid=' + accountId)

    wrapper.destroy()
  })

  it('updates an existing filing and routes to the dashboard when this is a draft filing and the File & Pay button ' +
    'is clicked and payment action is not required', async () => {
    // set necessary session variables
    sessionStorage.setItem('BASE_URL', 'https://base.url/')
    rootStore.setAuthorizedActions(PublicUserActions)

    // create local Vue and mock router
    const localVue = createLocalVue()
    localVue.use(VueRouter)
    const router = mockRouter.mock()
    router.push({ name: 'standalone-directors', query: { filingId: '123' } }) // existing filing id

    const wrapper = mount(StandaloneDirectorsFiling, {
      localVue,
      router,
      stubs: {
        CodDate: true,
        Directors: true,
        Certify: true,
        Affix: true,
        SbcFeeSummary: true,
        ConfirmDialog: true,
        PaymentErrorDialog: true,
        ResumeErrorDialog: true,
        SaveErrorDialog: true
      },
      vuetify
    })
    const vm: any = wrapper.vm as any

    // make sure form is validated
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // make sure a fee is required
    await wrapper.setData({ totalFee: 100 })

    // sanity check
    expect(vi.isMockFunction(window.location.assign)).toBe(true)
    expect(vm.isEditPageValid).toEqual(true)
    expect(vm.busySaving).toEqual(false)

    // FUTURE: verify that draft filing was fetched

    // verify that button is enabled
    const button = wrapper.find('#cod-file-pay-btn')
    expect(button.attributes('disabled')).toBeUndefined()

    // mock the navigate function
    const mockNavigate = vi.spyOn(utils, 'Navigate').mockImplementation(() => {
      return true
    })

    // click the File & Pay button and wait for async methods to finish
    await button.trigger('click')
    await flushPromises() // wait for save to complete and everything to update

    // verify v-tooltip text - To find out how to get the tool tip text outside the wrapper
    // const tooltipText = wrapper.find('#cod-file-pay-btn + span').text()
    // expect(tooltipText).toContain('Ensure all of your information is entered correctly before you File & Pay.')
    // expect(tooltipText).toContain('There is no opportunity to change information beyond this point.')

    // verify navigate to the new Dashboard URL
    const expectedUrl = '/CP0001191?filing_id=123'
    expect(mockNavigate).toHaveBeenCalledWith(expectedUrl)

    vi.restoreAllMocks()
    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 3B - Submitting filing that doesn\'t need to be paid', () => {
  beforeAll(() => {
    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'

    // mock "save and file" endpoint
    sinon.stub(axios, 'post').withArgs('https://business-api.url/v2/businesses/CP0001191/filings')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            'header': {
              'name': 'changeOfDirectors',
              'date': '2017-06-06T00:00:00+00:00',
              'effectiveDate': 'Tue, 06 Jun 2017 18:49:44 GMT',
              'submitter': 'cp0001191',
              'status': 'PAID', // API may return this or PENDING but we don't care
              'certifiedBy': 'Full Name',
              'email': 'no_one@never.get',
              'filingId': 123,
              'paymentToken': '321'
            }
          }
        }
      })))

    // mock "fetch tasks" endpoint
    sinon.stub(axios, 'get').withArgs('https://business-api.url/v2/businesses/CP0001191/tasks')
      .returns(new Promise(resolve => resolve({
        data: {
          'tasks': [
            {
              'task': {
                'filing': {
                  'header': {
                    'name': 'annualReport',
                    'ARFilingYear': 2017,
                    'status': 'NEW'
                  }
                }
              },
              'enabled': true,
              'order': 1
            }
          ]
        }
      })))
  })

  afterEach(() => {
    sinon.restore()
  })

  it('saves a new filing and routes to Dashboard URL when this is a new filing and the File & Pay button ' +
    'is clicked', async () => {
    const localVue = createLocalVue()
    localVue.use(VueRouter)
    const router = mockRouter.mock()
    router.push({ name: 'standalone-directors', query: { filingId: '0' } }) // new filing id

    const wrapper = shallowMount(StandaloneDirectorsFiling, { localVue, router })
    const vm: any = wrapper.vm as any

    // make sure form is validated
    await wrapper.setData({
      codDateValid: true,
      inFilingReview: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // mock the navigate function
    const mockNavigate = vi.spyOn(utils, 'Navigate').mockImplementation(() => {
      return true
    })

    // NB: can't find button because Vuetify hasn't rendered it
    // const button = wrapper.find('#cod-file-pay-btn')

    // work-around in lieu of clicking Pay & File button
    await vm.onClickFilePay()

    // verify navigate to the new Dashboard URL
    const expectedUrl = '/CP0001191?filing_id=123'
    expect(mockNavigate).toHaveBeenCalledWith(expectedUrl)

    vi.restoreAllMocks()
    wrapper.destroy()
  })

  it('When FF is true, saves a new filing and navigates to new Dashboard when ' +
    'this is a new filing and the File & Pay button is clicked', async () => {
    const localVue = createLocalVue()
    localVue.use(VueRouter)
    const router = mockRouter.mock()
    router.push({ name: 'standalone-directors', query: { filingId: '0' } }) // new filing id

    const wrapper = shallowMount(StandaloneDirectorsFiling, { localVue, router })
    const vm: any = wrapper.vm as any

    // make sure form is validated
    await wrapper.setData({
      codDateValid: true,
      inFilingReview: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })

    // mock the navigate function
    const mockNavigate = vi.spyOn(utils, 'Navigate').mockImplementation(() => {
      return true
    })
    rootStore.setFilingData([{} as any]) // dummy data
    await vm.onClickFilePay()

    const expectedUrl = '/CP0001191?filing_id=123'
    expect(mockNavigate).toHaveBeenCalledWith(expectedUrl)

    vi.restoreAllMocks()
    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 4 - Saving', () => {
  const { assign } = window.location

  beforeAll(() => {
    // mock the window.location.assign function
    delete window.location
    window.location = { assign: vi.fn() } as any

    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  afterAll(() => {
    window.location.assign = assign
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'
    businessStore.setFoundingDate('2000-01-01T00:00:00')

    // mock "save draft" endpoint
    sinon.stub(axios, 'post').withArgs('https://business-api.url/v2/businesses/CP0001191/filings?draft=true')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            'header': {
              'name': 'changeOfDirectors',
              'date': '2017-06-06T00:00:00+00:00',
              'effectiveDate': 'Tue, 06 Jun 2017 18:49:44 GMT',
              'submitter': 'cp0001191',
              'status': 'DRAFT',
              'certifiedBy': 'Full Name',
              'email': 'no_one@never.get',
              'filingId': 123
            }
          }
        }
      })))

    // mock "fetch tasks" endpoint
    sinon.stub(axios, 'get').withArgs('https://business-api.url/v2/businesses/CP0001191/tasks')
      .returns(new Promise(resolve => resolve({
        data: {
          'tasks': [
            {
              'task': {
                'filing': {
                  'header': {
                    'name': 'annualReport',
                    'ARFilingYear': 2017,
                    'status': 'NEW'
                  }
                }
              },
              'enabled': true,
              'order': 1
            }
          ]
        }
      })))
  })

  afterEach(() => {
    sinon.restore()
  })

  it('saves a new filing and stays on current page when the Save button is clicked',
    async () => {
      const $route = { query: { filingId: 0 } } // new filing id
      const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
      const vm = wrapper.vm as any

      // make sure form is validated
      await wrapper.setData({
        codDateValid: true,
        directorFormValid: true,
        certifyFormValid: true,
        folioNumberValid: true
      })
      rootStore.setFilingData([{} as any]) // dummy data

      // sanity check
      expect(vi.isMockFunction(window.location.assign)).toBe(true)

      // FUTURE: verify that new filing was created

      // verify that button is enabled
      const button = wrapper.find('#cod-save-btn')
      expect(button.attributes('disabled')).toBeUndefined()

      // click the Save button and wait for async methods to finish
      // await button.trigger('click')
      // work-around because click trigger isn't working
      await vm.onClickSave()

      // verify no redirection
      expect(window.location.assign).not.toHaveBeenCalled()

      // verify no routing
      expect(vm.$route.name).toBeUndefined()

      wrapper.destroy()
    }
  )

  it('saves a new filing and routes to Dashboard URL when the Save & Resume button is clicked', async () => {
    // create local Vue and mock router
    const localVue = createLocalVue()
    localVue.use(VueRouter)
    const router = mockRouter.mock()
    router.push({ name: 'standalone-directors', query: { filingId: '0' } }) // new filing id

    const wrapper = shallowMount(StandaloneDirectorsFiling, { localVue, router })
    const vm = wrapper.vm as any

    // make sure form is validated
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{} as any]) // dummy data

    // sanity check
    expect(vi.isMockFunction(window.location.assign)).toBe(true)

    // FUTURE: verify that new filing was created

    // verify that button is enabled
    const button = wrapper.find('#cod-save-resume-btn')
    expect(button.attributes('disabled')).toBeUndefined()

    // mock the navigate function
    const mockNavigate = vi.spyOn(utils, 'Navigate').mockImplementation(() => {
      return true
    })

    // click the Save & Resume Later button and wait for async methods to finish
    // await button.trigger('click')
    // work-around because click trigger isn't working
    await vm.onClickSaveResume()

    // verify navigate to the new Dashboard URL
    const expectedUrl = '/CP0001191'
    expect(mockNavigate).toHaveBeenCalledWith(expectedUrl)

    vi.restoreAllMocks()
    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - Part 5 - Data', () => {
  let wrapper: Wrapper<Vue>
  let vm: any
  let spy: any

  beforeAll(() => {
    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  beforeEach(async () => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    businessStore.setLegalType(CorpTypeCd.COOP)
    rootStore.currentDate = '2019-07-15'

    // mock "get tasks" endpoint - needed for hasPendingTasks()
    sinon
      .stub(axios, 'get')
      .withArgs('https://business-api.url/v2/businesses/CP0001191/tasks')
      .returns(new Promise(resolve => resolve({ data: { tasks: [] } })))

    // mock "save draft" endpoint - garbage response data, we aren't testing that
    spy = sinon.stub(axios, 'post').withArgs('https://business-api.url/v2/businesses/CP0001191/filings?draft=true')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': []
            },
            'business': {
            },
            'header': {
              'filingId': 123,
              'email': 'test@example.com'
            }
          }
        }
      })))

    // create local Vue and mock router
    const localVue = createLocalVue()
    localVue.use(VueRouter)
    const router = mockRouter.mock()
    router.push({ name: 'standalone-directors', query: { filingId: '0' } }) // new filing id

    wrapper = shallowMount(StandaloneDirectorsFiling, { localVue, router })
    vm = wrapper.vm

    // set up director data
    await wrapper.setData({
      updatedDirectors: [
        // unchanged director
        {
          officer: {
            firstName: 'Unchanged',
            lastName: 'lastname'
          },
          deliveryAddress: {
            streetAddress: 'a1',
            addressCity: 'city',
            addressCountry: 'country',
            postalCode: 'H0H0H0',
            addressRegion: 'BC'
          },
          appointmentDate: '2019-01-01',
          cessationDate: null,
          actions: []
        },
        // appointed director
        {
          officer: {
            firstName: 'Appointed',
            lastName: 'lastname'
          },
          deliveryAddress: {
            streetAddress: 'a1',
            addressCity: 'city',
            addressCountry: 'country',
            postalCode: 'H0H0H0',
            addressRegion: 'BC'
          },
          appointmentDate: '2019-01-01',
          cessationDate: null,
          actions: ['appointed']
        },
        // ceased director
        {
          officer: {
            firstName: 'Ceased',
            lastName: 'lastname'
          },
          deliveryAddress: {
            streetAddress: 'a1',
            addressCity: 'city',
            addressCountry: 'country',
            postalCode: 'H0H0H0',
            addressRegion: 'BC'
          },
          appointmentDate: '2019-01-01',
          cessationDate: '2019-03-25',
          actions: ['ceased']
        }
      ]
    })

    // make sure form is validated
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })

    vm.onDirectorsPaidChange(true)
  })

  afterEach(() => {
    sinon.restore()
    wrapper.destroy()
  })

  it('Includes complete list of directors in the filing data', async () => {
    // click the Save button
    // await wrapper.find('#cod-save-btn').trigger('click')
    // work-around because click trigger isn't working
    await vm.onClickSave()

    const payload = spy.args[0][1]

    // basic tests to pass ensuring structure of payload is as expected
    expect(payload.filing).toBeDefined()
    expect(payload.filing.changeOfDirectors).toBeDefined()

    const firstNames = payload.filing.changeOfDirectors.directors.map(el => el.officer.firstName)
    expect(firstNames).toContain('Unchanged')
    expect(firstNames).toContain('Appointed')
    expect(firstNames).toContain('Ceased')
  })

  it('Includes certification data in the header', async () => {
    // click the Save button
    // await wrapper.find('#cod-save-btn').trigger('click')
    // work-around because click trigger isn't working
    vm.certifiedBy = 'Full Name'
    await Vue.nextTick()

    await vm.onClickSave()

    const payload = spy.args[0][1]

    // basic tests to pass ensuring structure of payload is as expected
    expect(payload.filing).toBeDefined()
    expect(payload.filing.changeOfDirectors).toBeDefined()
    expect(payload.filing.header).toBeDefined()

    expect(payload.filing.header.certifiedBy).toBeDefined()
    expect(payload.filing.header.email).toBeDefined()
  })
})

describe('Standalone Directors Filing - Part 6 - Error/Warning Dialogs', () => {
  const { assign } = window.location

  beforeAll(() => {
    // mock the window.location.assign function
    delete window.location
    window.location = { assign: vi.fn() } as any

    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  afterAll(() => {
    window.location.assign = assign
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'

    const get = sinon.stub(axios, 'get')

    // mock "fetch a draft filing" endpoint
    get.withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123')
      .returns(new Promise(resolve => resolve({
        data:
        {
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            'header': {
              'name': 'changeOfDirectors',
              'date': '2017-06-06T00:00:00+00:00',
              'effectiveDate': 'Tue, 06 Jun 2017 18:49:44 GMT',
              'submitter': 'cp0001191',
              'status': 'DRAFT',
              'certifiedBy': 'Full Name',
              'email': 'no_one@never.get',
              'filingId': 123
            }
          }
        }
      })))

    // mock "fetch tasks" endpoint
    get.withArgs('https://business-api.url/v2/businesses/CP0001191/tasks')
      .returns(new Promise(resolve => resolve({
        data: {
          'tasks': [
            {
              'task': {
                'filing': {
                  'header': {
                    'name': 'annualReport',
                    'ARFilingYear': 2017,
                    'status': 'NEW'
                  }
                }
              },
              'enabled': true,
              'order': 1
            }
          ]
        }
      })))

    // mock "file post" endpoint
    const p1 = Promise.reject({
      response: {
        status: 400,
        data: {
          'errors': [
            { 'error': 'err msg post' }
          ],
          'warnings': [
            { 'warning': 'warn msg post' }
          ],
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            'header': {
              'name': 'changeOfDirectors',
              'date': '2017-06-06T00:00:00+00:00',
              'effectiveDate': 'Tue, 06 Jun 2017 18:49:44 GMT',
              'submitter': 'cp0001191',
              'status': 'PENDING',
              'filingId': 123,
              'certifiedBy': 'Full Name',
              'email': 'no_one@never.get',
              'paymentToken': '321'
            }
          }
        }
      }
    })
    p1.catch(() => {}) // pre-empt "unhandled promise rejection" warning
    sinon.stub(axios, 'post').withArgs('https://business-api.url/v2/businesses/CP0001191/filings').returns(p1)

    // mock "file put" endpoint
    const p2 = Promise.reject({
      response: {
        status: 400,
        data: {
          'errors': [
            { 'error': 'err msg put' }
          ],
          'warnings': [
            { 'warning': 'warn msg put' }
          ],
          'filing': {
            'changeOfDirectors': {
              'directors': sampleDirectors
            },
            'business': {
              'foundingDate': '2007-04-08T00:00:00+00:00',
              'identifier': 'CP0001191',
              'legalName': 'Legal Name - CP0001191'
            },
            'header': {
              'name': 'changeOfDirectors',
              'date': '2017-06-06T00:00:00+00:00',
              'effectiveDate': 'Tue, 06 Jun 2017 18:49:44 GMT',
              'submitter': 'cp0001191',
              'status': 'PENDING',
              'filingId': 123,
              'certifiedBy': 'Full Name',
              'email': 'no_one@never.get',
              'paymentToken': '321'
            }
          }
        }
      }
    })
    p2.catch(() => {}) // pre-empt "unhandled promise rejection" warning
    sinon.stub(axios, 'put').withArgs('https://business-api.url/v2/businesses/CP0001191/filings/123').returns(p2)
  })

  afterEach(() => {
    sinon.restore()
  })

  it('sets the required fields to display errors from the api after a POST call',
    async () => {
      const $route = { query: { filingId: 0 } } // new filing id
      const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
      const vm = wrapper.vm as any

      // make sure form is validated
      await wrapper.setData({
        inFilingReview: true,
        codDateValid: true,
        directorFormValid: true,
        certifyFormValid: true,
        folioNumberValid: true
      })
      rootStore.setFilingData([{} as any]) // dummy data

      // sanity check
      expect(vi.isMockFunction(window.location.assign)).toBe(true)

      // FUTURE: verify that draft filing was fetched

      // NB: can't find button because Vuetify hasn't rendered it
      // const button = wrapper.find('#cod-file-pay-btn')

      // work-around in lieu of clicking Pay & File button
      await vm.onClickFilePay()

      // verify error dialog values set to what was returned
      expect(vm.saveErrorReason).toBeTruthy()
      expect(vm.saveErrors.length).toBe(1)
      expect(vm.saveErrors[0].error).toBe('err msg post')
      expect(vm.saveWarnings.length).toBe(1)
      expect(vm.saveWarnings[0].warning).toBe('warn msg post')

      wrapper.destroy()
    }
  )

  it('sets the required fields to display errors from the api after a PUT call',
    async () => {
      const $route = { query: { filingId: 123 } } // existing filing id
      const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })
      const vm = wrapper.vm as any

      // make sure form is validated
      await wrapper.setData({
        inFilingReview: true,
        codDateValid: true,
        directorFormValid: true,
        certifyFormValid: true,
        folioNumberValid: true
      })
      rootStore.setFilingData([{} as any]) // dummy data

      // sanity check
      expect(vi.isMockFunction(window.location.assign)).toBe(true)

      // FUTURE: verify that draft filing was fetched

      // NB: can't find button because Vuetify hasn't rendered it
      // const button = wrapper.find('#cod-file-pay-btn')

      // work-around in lieu of clicking Pay & File button
      await vm.onClickFilePay()

      // verify error dialog values set to what was returned
      expect(vm.saveErrorReason).toBeTruthy()
      expect(vm.saveErrors.length).toBe(1)
      expect(vm.saveErrors[0].error).toBe('err msg put')
      expect(vm.saveWarnings.length).toBe(1)
      expect(vm.saveWarnings[0].warning).toBe('warn msg put')

      wrapper.destroy()
    }
  )
})

describe('Standalone Directors Filing - payment required error', () => {
  const { assign } = window.location

  beforeAll(() => {
    // mock the window.location.assign function
    delete window.location
    window.location = { assign: vi.fn() } as any

    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })
  })

  afterAll(() => {
    window.location.assign = assign
  })

  beforeEach(() => {
    // init store
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalType(CorpTypeCd.COOP)
    businessStore.setLegalName('Legal Name - CP0001191')
    rootStore.currentDate = '2019-07-15'

    // mock "file post" endpoint, with a pay error response
    const p1 = Promise.reject({
      response: {
        status: 402,
        data: {
          errors: [
            { message: 'payment required' }
          ],
          filing: {
            annualReport: {
              annualGeneralMeetingDate: '2018-07-15'
            },
            business: {
              foundingDate: '2007-04-08',
              identifier: 'CP0001191',
              legalName: 'Legal Name - CP0001191'
            },
            header: {
              name: 'annualReport',
              date: '2017-06-06',
              submitter: 'cp0001191',
              status: 'DRAFT',
              certifiedBy: 'Full Name',
              email: 'no_one@never.get',
              filingId: 123,
              isPaymentActionRequired: true
            }
          }
        }
      }
    })
    p1.catch(() => {}) // pre-empt "unhandled promise rejection" warning
    sinon.stub(axios, 'post').withArgs('https://business-api.url/v2/businesses/CP0001191/filings').returns(p1)
  })

  it('handles error on File and Save', async () => {
    // set necessary session variables
    sessionStorage.setItem('BASE_URL', 'https://base.url/')
    sessionStorage.setItem('AUTH_WEB_URL', 'https://auth-web.url/')
    rootStore.setAuthorizedActions(PublicUserActions)

    const get = sinon.stub(axios, 'get')

    get.withArgs('https://business-api.url/v2/businesses/CP0001191/tasks')
      .returns(new Promise(resolve => resolve({ data: { tasks: [] } })))

    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = mount(StandaloneDirectorsFiling, {
      mocks: { $route },
      stubs: {
        CodDate: true,
        Directors: true,
        Certify: true,
        Affix: true,
        SbcFeeSummary: true,
        ConfirmDialog: true,
        PaymentErrorDialog: true,
        ResumeErrorDialog: true,
        SaveErrorDialog: true
      },
      vuetify
    })
    const vm: any = wrapper.vm

    // make sure form is validated
    await wrapper.setData({
      inFilingReview: true,
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })
    rootStore.setFilingData([{ filingTypeCode: FilingCodes.DIRECTOR_CHANGE_OT,
      entityType: CorpTypeCd.COOP } as any])

    // stub address data
    await wrapper.setData({
      addresses: {
        registeredOffice: {
          deliveryAddress: {},
          mailingAddress: {}
        }
      }
    })

    // make sure a fee is required
    await wrapper.setData({ totalFee: 100 })

    // sanity check
    expect(vm.saveErrors).toStrictEqual([])

    const button = wrapper.find('#cod-file-pay-btn')
    expect(button.attributes('disabled')).toBeUndefined()

    // click the File & Pay button
    // await button.trigger('click')
    // work-around because click trigger isn't working
    await vm.onClickFilePay()

    // verify an error has been received
    expect(vm.saveErrors).toStrictEqual([{ message: 'payment required' }])

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - date computation', () => {
  beforeAll(() => {
    rootStore.setAuthorizedActions(BusinessRegistryStaffActions)
    rootStore.setCurrentDate('2026-03-16')
  })

  it('shows correct earliest date to set for BEN with FF disabled', () => {
    // return the value we want for the test
    vi.spyOn(FeatureFlags, 'GetFeatureFlag').mockReturnValue(false)

    // init business
    businessStore.setIdentifier('BC1234567')
    businessStore.setLegalType(CorpTypeCd.BENEFIT_COMPANY)
    businessStore.setFoundingDate('2020-06-01T12:00:00') // Pacific Daylight Time

    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })

    // set date
    businessStore.setLastDirectorChangeDate('2024-12-31') // Pacific Standard Time

    // verify Earliest Date To Set is last director change date
    expect(wrapper.vm.earliestDateToSet).toBe('December 31, 2024')

    // set date
    businessStore.setLastDirectorChangeDate('') // no director change since incorporation

    // verify Earliest Date To Set is founding date
    expect(wrapper.vm.earliestDateToSet).toBe('June 1, 2020')

    wrapper.destroy()
  })

  it('shows correct earliest date to set for BEN with FF enabled', () => {
    // return the value we want for the test
    vi.spyOn(FeatureFlags, 'GetFeatureFlag').mockReturnValue(true)

    // init business
    businessStore.setIdentifier('BC1234567')
    businessStore.setLegalType(CorpTypeCd.BENEFIT_COMPANY)
    businessStore.setFoundingDate('2020-06-01T12:00:00') // Pacific Daylight Time

    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })

    // set date
    businessStore.setLastDirectorChangeDate('2024-12-31') // Pacific Standard Time

    // verify Earliest Date To Set is founding date
    expect(wrapper.vm.earliestDateToSet).toBe('June 1, 2020')

    // set date
    businessStore.setLastDirectorChangeDate('') // no director change since incorporation

    // verify Earliest Date To Set is founding date
    expect(wrapper.vm.earliestDateToSet).toBe('June 1, 2020')

    wrapper.destroy()
  })

  it('shows correct earliest date to set for COOP', () => {
    // init business
    businessStore.setIdentifier('CP0001191')
    businessStore.setLegalType(CorpTypeCd.COOP)
    businessStore.setFoundingDate('2018-03-01T12:00:00')

    const $route = { query: { filingId: 0 } } // new filing id
    const wrapper = shallowMount(StandaloneDirectorsFiling, { mocks: { $route } })

    // set dates
    businessStore.setLastDirectorChangeDate('2024-12-31') // Pacific Standard Time
    businessStore.setLastAnnualReportDate('2025-12-31') // Pacific Standard Time

    // verify Earliest Date To Set is last annual report date
    expect(wrapper.vm.earliestDateToSet).toBe('December 31, 2025')

    // set dates
    businessStore.setLastDirectorChangeDate('2024-12-31') // Pacific Standard Time
    businessStore.setLastAnnualReportDate('') // no annual report since incorporation

    // verify Earliest Date To Set is last director change date
    expect(wrapper.vm.earliestDateToSet).toBe('December 31, 2024')

    // set dates
    businessStore.setLastDirectorChangeDate('') // no director change since incorporation
    businessStore.setLastAnnualReportDate('') // no annual report since incorporation

    // verify Earliest Date To Set is founding date
    expect(wrapper.vm.earliestDateToSet).toBe('March 1, 2018')

    wrapper.destroy()
  })
})

describe('Standalone Directors Filing - future-ceased directors', () => {
  let wrapper: Wrapper<Vue>
  let vm: any

  const UNCHANGED_DIRECTOR = {
    actions: [],
    appointmentDate: '2026-01-01',
    cessationDate: null,
    deliveryAddress: {
      addressCity: 'City',
      addressCountry: 'CA',
      addressRegion: 'BC',
      postalCode: 'V8V 8V8',
      streetAddress: 'Street'
    },
    officer: {
      firstName: 'Unchanged',
      lastName: 'Lastname'
    }
  }

  const FUTURE_CEASED_DIRECTOR = {
    actions: [],
    appointmentDate: '2026-01-01',
    cessationDate: '2026-04-01',
    deliveryAddress: {
      addressCity: 'City',
      addressCountry: 'CA',
      addressRegion: 'BC',
      postalCode: 'V8V 8V8',
      streetAddress: 'Street'
    },
    officer: {
      firstName: 'Future-Ceased',
      lastName: 'Lastname'
    }
  }

  const CEASED_DIRECTOR = {
    actions: ['ceased'],
    appointmentDate: '2026-01-01',
    cessationDate: '2019-03-30',
    deliveryAddress: {
      addressCity: 'City',
      addressCountry: 'CA',
      addressRegion: 'BC',
      postalCode: 'V8V 8V8',
      streetAddress: 'Street'
    },
    officer: {
      firstName: 'Ceased',
      lastName: 'Lastname'
    }
  }

  beforeAll(() => {
    // set configurations
    configurationStore.setConfiguration({
      'VUE_APP_BUSINESS_API_URL': 'https://business-api.url/',
      'VUE_APP_BUSINESS_API_VERSION_2': 'v2'
    })

    // init store
    businessStore.setIdentifier('BC1234567')
    businessStore.setLegalName('Legal Name - BC1234567')
    businessStore.setLegalType(CorpTypeCd.BENEFIT_COMPANY)
    rootStore.setAuthorizedActions(PublicUserActions)
    rootStore.setCurrentDate('2026-03-30')
  })

  beforeEach(async () => {
    // create local Vue and mock router
    const localVue = createLocalVue()
    localVue.use(VueRouter)
    const router = mockRouter.mock()
    router.push({ name: 'standalone-directors', query: { filingId: '0' } }) // new filing id

    wrapper = shallowMount(StandaloneDirectorsFiling, { localVue, router })
    vm = wrapper.vm

    // mock hasPendingTasks()
    vi.spyOn(BusinessServices, 'hasPendingTasks').mockResolvedValue(false)

    // mock createFiling()
    vi.spyOn(BusinessServices, 'createFiling').mockResolvedValue(undefined as any)

    // set up in-memory director data
    await wrapper.setData({
      updatedDirectors: [UNCHANGED_DIRECTOR, FUTURE_CEASED_DIRECTOR, CEASED_DIRECTOR]
    })

    // make sure form is validated
    await wrapper.setData({
      codDateValid: true,
      directorFormValid: true,
      certifyFormValid: true,
      folioNumberValid: true
    })

    // add paid change code
    vm.onDirectorsPaidChange(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    wrapper.destroy()
  })

  it('Includes complete list of directors in draft data', async () => {
    // trigger "save draft" action
    await vm.onClickSave()

    // verify filing body -- should include all directors
    expect(BusinessServices.createFiling).toHaveBeenCalledWith('BC1234567', expect.objectContaining(
      { changeOfDirectors: { directors: [UNCHANGED_DIRECTOR, FUTURE_CEASED_DIRECTOR, CEASED_DIRECTOR] } }
    ), true)
  })

  it('Excludes unchanged future-ceased directors from submitted data', async () => {
    // trigger "submit filing" action
    await vm.onClickFilePay()

    // verify filing body - should include unchanged and ceased director but not future-ceased director

    expect(BusinessServices.createFiling).toHaveBeenCalledWith('BC1234567', expect.objectContaining(
      { changeOfDirectors: { directors: [UNCHANGED_DIRECTOR, CEASED_DIRECTOR] } }
    ), false)
  })

  it('Includes changed future-ceased directors without their cessation date in submitted data', async () => {
    // a back-dated filing may change the address of a director ceased after the COD date
    const FUTURE_CEASED_CHANGED_DIRECTOR = {
      ...FUTURE_CEASED_DIRECTOR,
      actions: ['addressChanged'],
      deliveryAddress: { ...FUTURE_CEASED_DIRECTOR.deliveryAddress, streetAddress: 'New Street' }
    }
    await wrapper.setData({ updatedDirectors: [FUTURE_CEASED_DIRECTOR, FUTURE_CEASED_CHANGED_DIRECTOR] })

    // trigger "submit filing" action
    await vm.onClickFilePay()

    // verify filing body - the changed director is sent with a null cessation date (the api already
    // holds it and rejects one on a director that is not ceased in this filing); the unchanged one is dropped
    expect(BusinessServices.createFiling).toHaveBeenCalledWith('BC1234567', expect.objectContaining(
      { changeOfDirectors: { directors: [{ ...FUTURE_CEASED_CHANGED_DIRECTOR, cessationDate: null }] } }
    ), false)
  })

  it('Converts null first names to empty strings in submitted data', async () => {
    // simulate a legacy (eg, COLIN) director with no first name
    const NULL_NAME_DIRECTOR = {
      ...UNCHANGED_DIRECTOR,
      actions: ['addressChanged'],
      officer: {
        firstName: null,
        lastName: 'Lastname',
        prevFirstName: null,
        prevLastName: 'Lastname'
      }
    }
    await wrapper.setData({ updatedDirectors: [NULL_NAME_DIRECTOR] })

    // trigger "submit filing" action
    await vm.onClickFilePay()

    // verify filing body - null first name and prev first name should be empty strings
    expect(BusinessServices.createFiling).toHaveBeenCalledWith('BC1234567', expect.objectContaining(
      {
        changeOfDirectors: {
          directors: [expect.objectContaining({
            officer: {
              firstName: '',
              lastName: 'Lastname',
              prevFirstName: '',
              prevLastName: 'Lastname'
            }
          })]
        }
      }
    ), false)
  })
})
