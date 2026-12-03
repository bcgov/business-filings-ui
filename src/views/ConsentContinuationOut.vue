<template>
  <div id="consent-continuation-out">
    <AuthErrorDialog
      attach="#consent-continuation-out"
      :dialog="authErrorDialog"
      :title="'Access Restricted'"
      :text="`You are not authorized to complete this action.`"
      @exit="goToDashboard(true)"
    />
    <ConfirmDialog
      ref="confirm"
      attach="#consent-continuation-out"
    />

    <PaymentErrorDialog
      attach="#consent-continuation-out"
      filingName="Consent to Continuation Out"
      :dialog="paymentErrorDialog"
      :errors="saveErrors"
      :warnings="saveWarnings"
      @exit="onPaymentErrorDialogExit()"
    />

    <ResumeErrorDialog
      attach="#consent-continuation-out"
      :dialog="resumeErrorDialog"
      @exit="goToDashboard(true)"
    />

    <SaveErrorDialog
      attach="#consent-continuation-out"
      filingName="Consent to Continuation Out"
      :dialog="!!saveErrorReason"
      :disableRetry="busySaving"
      :errors="saveErrors"
      :warnings="saveWarnings"
      @exit="saveErrorReason=null"
      @retry="onSaveErrorDialogRetry()"
      @okay="onSaveErrorDialogOkay()"
    />

    <StaffPaymentDialog
      :staffPaymentData.sync="staffPaymentData"
      attach="#consent-continuation-out"
      :dialog="staffPaymentDialog"
      :loading="filingPaying"
      @exit="staffPaymentDialog=false"
      @submit="onClickFilePay(true)"
    />

    <!-- Initial Page Load Transition -->
    <v-fade-transition>
      <div
        v-show="showLoadingContainer"
        class="loading-container"
      >
        <div class="loading__content">
          <v-progress-circular
            color="primary"
            :size="50"
            indeterminate
          />
          <div class="loading-msg">
            {{ loadingMessage }}
          </div>
        </div>
      </div>
    </v-fade-transition>

    <!-- Main Body -->
    <v-container
      v-if="dataLoaded"
      class="view-container"
    >
      <v-row>
        <v-col
          cols="12"
          lg="9"
        >
          <article id="consent-article">
            <!-- Page Title -->
            <header>
              <h1 id="consent-header">
                Six-Month Consent to Continue Out
              </h1>
            </header>

            <v-alert
              type="warning"
              outlined
              icon="mdi-alert"
              class="correction-alert"
            >
              <p class="alertMsg">
                <strong>Important:</strong> Make sure the information you are providing is correct.
                Corrections cannot be made after submission. You will need to resubmit if there are any errors.
              </p>
            </v-alert>

            <!-- Detail (staff only) -->
            <section v-if="IsAuthorized(AuthorizedActions.STAFF_FILINGS)">
              <header class="pb-4">
                <h2>Filing Detail</h2>
              </header>
              <div
                id="detail-section"
                :class="{ 'invalid-section': !detailValid && showErrors }"
              >
                <v-card
                  flat
                  class="py-8 px-5"
                >
                  <v-row no-gutters>
                    <v-col
                      cols="12"
                      sm="3"
                      class="pr-4"
                    >
                      <strong :class="{ 'app-red': !detailValid && showErrors }">Consent to Continue Out Detail</strong>
                    </v-col>
                    <v-col
                      cols="12"
                      sm="9"
                    >
                      <DetailComment
                        v-model="detail"
                        placeholder="Add a filing detail that will appear on the ledger for this business (Optional)"
                        :maxLength="1900"
                        :rows="1"
                        optional
                        :validateForm="showErrors"
                        @valid="detailValid=$event"
                      />
                    </v-col>
                  </v-row>
                </v-card>
              </div>
            </section>

            <!-- Jurisdiction Information -->
            <section>
              <header>
                <h2>Jurisdiction Information</h2>
                <p class="grey-text">
                  Enter the Jurisdiction you will be Continuing Out to.
                </p>
              </header>
              <div
                id="foreign-jurisdiction-section"
                :class="{ 'invalid-foreign-jurisdiction': !foreignJurisdictionValid && showErrors }"
              >
                <v-card
                  flat
                  class="pt-6 px-4"
                >
                  <ForeignJurisdiction
                    ref="foreignJurisdictionRef"
                    :validateForm="showErrors"
                    :draftCountry="draftCountry"
                    :draftRegion="draftRegion"
                    @update:country="selectedCountry=$event"
                    @update:region="selectedRegion=$event"
                    @valid="foreignJurisdictionValid=$event"
                  />
                </v-card>
              </div>
            </section>

            <!-- Documents Delivery -->
            <section>
              <header>
                <h2>Document Delivery</h2>
                <p class="grey-text">
                  Copies of the consent to continue out documents will be sent to the email addresses listed below.
                </p>
              </header>
              <div
                id="document-delivery-section"
                :class="{ 'invalid-section': !documentDeliveryValid && showErrors }"
              >
                <v-card
                  flat
                  class="py-8 px-5"
                >
                  <DocumentDelivery
                    :editableCompletingParty="true"
                    :contactValue="getBusinessEmail"
                    contactLabel="Business Office"
                    :documentOptionalEmail="documentOptionalEmail"
                    @update:optionalEmail="documentOptionalEmail=$event"
                    @valid="documentDeliveryValid=$event"
                  />
                </v-card>
              </div>
            </section>

            <!-- Folio Number -->
            <section v-if="!IsAuthorized(AuthorizedActions.STAFF_PAYMENT)">
              <div
                id="folio-number-section"
                :class="{ 'invalid-section': !folioNumberValid && showErrors }"
              >
                <TransactionalFolioNumber
                  :transactionalFolioNumber="getTransactionalFolioNumber"
                  @change="onTransactionalFolioNumberChange"
                  @valid="folioNumberValid = $event"
                />
              </div>
            </section>

            <!-- Completing Party Confirmation -->
            <section>
              <header>
                <h2>Completing Party Confirmation</h2>
                <p class="grey-text">
                  The following information must be confirmed before submitting this filing.
                </p>
              </header>
              <div
                id="confirm-completion-party-section"
                :class="{ 'invalid-section': (!isCertified ||
                  (IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) && !certifiedBy)) && showErrors }"
              >
                <v-card
                  flat
                  class="py-8 px-5"
                >
                  <v-row no-gutters>
                    <v-col
                      cols="12"
                      sm="3"
                      class="pr-4"
                    >
                      <div class="title-label">
                        Confirm
                      </div>
                      <p
                        v-if="!isCertified && showErrors"
                        class="app-red mt-1"
                        style="font-size: 0.875rem"
                      >
                        Check this box to continue
                      </p>
                    </v-col>
                    <v-col
                      cols="12"
                      sm="9"
                    >
                      <!-- Staff name input (above the checkbox) -->
                      <v-text-field
                        v-if="IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE)"
                        v-model="certifiedBy"
                        class="mb-4"
                        filled
                        label="Legal name of completing party"
                        :rules="[v => !!v || 'Please enter the full legal name of the completing party']"
                        :error="showErrors && !certifiedBy"
                        :error-messages="showErrors && !certifiedBy
                          ? ['Please enter the full legal name of the completing party'] : []"
                      />
                      <v-checkbox
                        v-model="isCertified"
                        class="mt-0 pa-5 bg-certify"
                        hide-details
                        :rules="[v => !!v || '']"
                        :error="!isCertified && showErrors"
                      >
                        <template #label>
                          <span>
                            I, <strong>{{ certifiedBy || (IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE)
                              ? '[Legal name of completing party]' : getUserFullName) }}</strong>,
                            the completing party, confirm that the laws of the foreign jurisdiction to which the
                            continued corporation will be subject provide, in effect, for the following:
                            <ul class="mt-2 ml-4">
                              <li class="mb-2">
                                the property, rights and interest of the company continue to be the property, rights
                                and interests of the continued corporation,
                              </li>
                              <li class="mb-2">
                                the continued corporation continues to be liable for the obligations of the company,
                              </li>
                              <li class="mb-2">
                                an existing cause of action, claim or liability to prosecution is unaffected,
                              </li>
                              <li class="mb-2">
                                a legal proceeding being prosecuted or pending by or against the company may be
                                prosecuted or its prosecution may be continued, as the case may be, by or against the
                                continued corporation, and
                              </li>
                              <li>
                                a conviction against, or a ruling, or judgment in favour of or against, the company
                                may be enforced by or against the continued corporation.
                              </li>
                            </ul>
                          </span>
                        </template>
                      </v-checkbox>
                    </v-col>
                  </v-row>
                </v-card>
              </div>
            </section>

            <!-- Certify -->
            <section>
              <header>
                <h2>Certify</h2>
                <p class="grey-text">
                  Certify the completing party's authorization to complete and submit this filing. The name of
                  the person submitting this filing will be displayed in the history of filings for this
                  {{ displayName() }}.
                </p>
              </header>
              <div
                id="certify-form-section"
                :class="{ 'invalid-section': !certifyFormValid && showErrors }"
              >
                <Certify
                  ref="certifyRef"
                  :isCertified.sync="isCertifyChecked"
                  :certifiedBy.sync="certifiedBy"
                  :class="{ 'invalid-certify': !certifyFormValid && showErrors }"
                  :disableEdit="!IsAuthorized(AuthorizedActions.EDITABLE_CERTIFY_NAME)"
                  :entityDisplay="displayName()"
                  :message="certifyText(FilingCodes.ANNUAL_REPORT_OT)"
                  :showLegalName="false"
                  :validateForm="showErrors"
                  authorizationMode="completing-party"
                  @valid="certifyFormValid=$event"
                />
              </div>
            </section>

            <!-- Court Order and Plan of Arrangement -->
            <section v-if="IsAuthorized(AuthorizedActions.COURT_ORDER_POA)">
              <header>
                <h2>Court Order and Plan of Arrangement</h2>
                <p class="grey-text">
                  If this filing is pursuant to a court order, enter the court order number. If this filing is pursuant
                  to a plan of arrangement, enter the court order number and select Plan of Arrangement.
                </p>
              </header>
              <div
                id="court-order-section"
                :class="{ 'invalid-section': !courtOrderValid && showErrors }"
              >
                <v-card
                  flat
                  class="py-8 px-5"
                >
                  <CourtOrderPoa
                    :autoValidation="showErrors"
                    :courtOrderNumberRequired="false"
                    :draftCourtOrderNumber="fileNumber"
                    :hasDraftPlanOfArrangement="hasPlanOfArrangement"
                    @emitCourtNumber="fileNumber=$event"
                    @emitPoa="hasPlanOfArrangement=$event"
                    @emitValid="courtOrderValid=$event"
                  />
                </v-card>
              </div>
            </section>
          </article>
        </v-col>

        <v-col
          cols="12"
          lg="3"
          style="position: relative"
        >
          <aside>
            <affix
              relative-element-selector="#consent-article"
              :offset="{ top: 120, bottom: 40 }"
            >
              <SbcFeeSummary
                :filingData="filingData"
                :payURL="getPayApiUrl"
                @total-fee="totalFee=$event"
              />
            </affix>
          </aside>
        </v-col>
      </v-row>
    </v-container>

    <!-- Buttons -->
    <v-container
      id="consent-buttons-container"
      class="list-item"
    >
      <div class="buttons-left">
        <v-btn
          id="consent-save-btn"
          large
          :disabled="busySaving || !IsAuthorized(AuthorizedActions.SAVE_DRAFT)"
          :loading="saving"
          @click="onClickSave()"
        >
          <span>Save</span>
        </v-btn>
        <v-btn
          id="consent-save-resume-btn"
          large
          :disabled="busySaving || !IsAuthorized(AuthorizedActions.SAVE_DRAFT)"
          :loading="savingResuming"
          @click="onClickSaveResume()"
        >
          <span>Save and Resume Later</span>
        </v-btn>
      </div>

      <div class="buttons-right">
        <v-tooltip
          top
          color="tooltipColor"
          content-class="top-tooltip"
        >
          <template #activator="{ on }">
            <div
              class="d-inline"
              v-on="on"
            >
              <v-btn
                id="consent-file-pay-btn"
                color="primary"
                large
                :disabled="busySaving || !IsAuthorized(AuthorizedActions.FILE_AND_PAY)"
                :loading="filingPaying"
                @click="onClickFilePay()"
              >
                <span>{{ isPayRequired ? "File and Pay" : "File Now (no fee)" }}</span>
              </v-btn>
            </div>
          </template>
          Ensure all of your information is entered correctly before you File.<br>
          There is no opportunity to change information beyond this point.
        </v-tooltip>

        <v-btn
          id="consent-cancel-btn"
          large
          :disabled="busySaving"
          @click="goToDashboard()"
        >
          <span>Cancel</span>
        </v-btn>
      </div>
    </v-container>
  </div>
</template>

<script lang="ts">
import { Component, Mixins, Watch } from 'vue-property-decorator'
import { Action, Getter } from 'pinia-class'
import { StatusCodes } from 'http-status-codes'
import { IsAuthorized } from '@/utils'
import SbcFeeSummary from 'sbc-common-components/src/components/SbcFeeSummary.vue'
import { Certify, DetailComment, ForeignJurisdiction, TransactionalFolioNumber } from '@/components/common'
import { AuthErrorDialog, ConfirmDialog, PaymentErrorDialog, ResumeErrorDialog, SaveErrorDialog, StaffPaymentDialog }
  from '@/components/dialogs'
import { CommonMixin, DateMixin, FilingMixin, ResourceLookupMixin } from '@/mixins'
import { BusinessServices, EnumUtilities } from '@/services'
import { AuthorizedActions, EffectOfOrderTypes, FilingStatus, SaveErrorReasons } from '@/enums'
import { FilingCodes, FilingTypes, StaffPaymentOptions } from '@bcrs-shared-components/enums'
import { ConfirmDialogType, StaffPaymentIF, UserInfoIF } from '@/interfaces'
import { CourtOrderPoa } from '@bcrs-shared-components/court-order-poa'
import { DocumentDelivery } from '@bcrs-shared-components/document-delivery'
import { useBusinessStore, useConfigurationStore, useRootStore } from '@/stores'

@Component({
  components: {
    AuthErrorDialog,
    Certify,
    ConfirmDialog,
    CourtOrderPoa,
    DetailComment,
    DocumentDelivery,
    ForeignJurisdiction,
    PaymentErrorDialog,
    ResumeErrorDialog,
    SaveErrorDialog,
    SbcFeeSummary,
    StaffPaymentDialog,
    TransactionalFolioNumber
  }
})
export default class ConsentContinuationOut extends Mixins(CommonMixin, DateMixin, FilingMixin, ResourceLookupMixin) {
  // Refs
  $refs!: {
    confirm: ConfirmDialogType,
    certifyRef: Certify,
    foreignJurisdictionRef: ForeignJurisdiction
  }

  @Action(useRootStore) setTransactionalFolioNumber!: (x: string) => void

  @Getter(useConfigurationStore) getAuthWebUrl!: string
  @Getter(useRootStore) getBusinessEmail!: string
  @Getter(useRootStore) getFolioNumber!: string
  @Getter(useConfigurationStore) getBusinessApiUrl!: string
  @Getter(useBusinessStore) getLegalName!: string
  @Getter(useConfigurationStore) getPayApiUrl!: string
  @Getter(useRootStore) getTransactionalFolioNumber!: string
  @Getter(useRootStore) getUserInfo!: UserInfoIF

  // enum for template
  readonly FilingCodes = FilingCodes
  readonly AuthorizedActions = AuthorizedActions
  readonly IsAuthorized = IsAuthorized

  // variables for Completing Party Confirmation checkbox (maps to authorizationReceived)
  isCertified = false

  // variables for Certify component
  certifiedBy = ''
  isCertifyChecked = false
  certifyFormValid = false

  // variables for Courder Order POA component
  fileNumber = ''
  hasPlanOfArrangement = false
  courtOrderValid = true

  // variables for DetailComment component
  detail = ''
  detailValid = true

  // variables for Foreign Jurisdiction component
  draftCountry = ''
  draftRegion = ''
  selectedCountry = ''
  selectedRegion = ''
  foreignJurisdictionValid = false

  // variables for Document Delivery component
  documentDeliveryValid = true
  documentOptionalEmail = ''

  // variables for Transactional Folio Number component
  folioNumberValid = true

  // variables for staff payment
  staffPaymentData = { option: StaffPaymentOptions.NONE } as StaffPaymentIF
  staffPaymentDialog = false

  // variables for displaying dialogs
  authErrorDialog = false
  resumeErrorDialog = false
  saveErrorReason = null as SaveErrorReasons
  paymentErrorDialog = false

  // other variables
  totalFee = 0
  dataLoaded = false
  loadingMessage = ''
  filingId = 0 // id of this consent to continuation out filing
  savedFiling: any = null // filing during save
  saving = false // true only when saving
  savingResuming = false // true only when saving and resuming
  showErrors = false // true when we press on File and Pay (trigger validation)
  filingPaying = false // true only when filing and paying
  haveChanges = false
  saveErrors = []
  saveWarnings = []

  /** True if loading container should be shown, else False. */
  get showLoadingContainer (): boolean {
    // show loading container when data isn't yet loaded and when
    // no dialogs are displayed (otherwise dialogs may be hidden)
    return (!this.dataLoaded && !this.saveErrorReason && !this.paymentErrorDialog)
  }

  /** The Base URL string. */
  get baseUrl (): string {
    return sessionStorage.getItem('BASE_URL')
  }

  /** True if page is valid, else False. */
  get isPageValid (): boolean {
    const staffNameValid = !IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) || !!this.certifiedBy
    return (
      this.isCertified &&
      staffNameValid &&
      this.certifyFormValid &&
      this.detailValid &&
      this.foreignJurisdictionValid &&
      this.documentDeliveryValid &&
      this.courtOrderValid &&
      this.folioNumberValid
    )
  }

  /** Returns the logged-in user's full name for non-staff users. */
  get getUserFullName (): string {
    return this.getUserInfo ? `${this.getUserInfo.firstname} ${this.getUserInfo.lastname}` : ''
  }

  /** True when saving, saving and resuming, or filing and paying. */
  get busySaving (): boolean {
    return (this.saving || this.savingResuming || this.filingPaying)
  }

  /** True if payment is required, else False. */
  get isPayRequired (): boolean {
    // FUTURE: modify rule here as needed
    return (this.totalFee > 0)
  }

  /** Called when component is created. */
  created (): void {
    // init
    this.setFilingData([])
    // Check priv's
    if (!IsAuthorized(AuthorizedActions.CONSENT_CONTINUATION_OUT_FILING)) {
      // user is not authorized for consent continuation out filings, so route to dashboard
      this.authErrorDialog = true
      return
    }
    // before unloading this page, if there are changes then prompt user
    window.onbeforeunload = (event) => {
      if (this.haveChanges) {
        event.preventDefault()
        // NB: custom text is not supported in all browsers
        event.returnValue = 'You have unsaved changes. Are you sure you want to leave?'
      }
    }

    // this is the id of THIS filing
    // if 0, this is a new filing
    // otherwise it's a draft filing
    this.filingId = +this.$route.query.filingId // number or NaN

    // if required data isn't set, go back to dashboard
    if (isNaN(this.filingId)) {
      this.navigateToBusinessDashboard(this.getIdentifier)
    }
  }

  /** Called when component is mounted. */
  async mounted (): Promise<void> {
    // wait until entire view is rendered (including all child components)
    // see https://v3.vuejs.org/api/options-lifecycle-hooks.html#mounted
    await this.$nextTick()

    if (this.filingId > 0) {
      this.loadingMessage = 'Resuming Your Consent to Continuation Out'
    } else {
      this.loadingMessage = 'Preparing Your Consent to Continuation Out'
    }

    // fetch draft (which may overwrite some properties)
    if (this.filingId > 0) {
      await this.fetchDraftFiling()
    }

    this.dataLoaded = true

    // Pre-populate certifiedBy with the logged in user's name if no permission for blank certificate.
    // Required for all entity types so the completing party name appears on the CCO report.
    if (!IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) && this.getUserInfo && !this.certifiedBy) {
      this.certifiedBy = this.getUserInfo.firstname + ' ' + this.getUserInfo.lastname
    }

    // always include consent continue out code
    // use existing Priority and Waive Fees flags
    this.updateFilingData('add', FilingCodes.CONSENT_CONTINUATION_OUT, this.staffPaymentData.isPriority,
      (this.staffPaymentData.option === StaffPaymentOptions.NO_FEE))
  }

  /** Called just before this component is destroyed. */
  beforeDestroy (): void {
    // remove event handler
    window.onbeforeunload = null
  }

  /** Fetches the draft consent filing. */
  async fetchDraftFiling (): Promise<void> {
    const url = `${this.getBusinessApiUrl}businesses/${this.getIdentifier}/filings/${this.filingId}`
    await BusinessServices.fetchFiling(url).then(filing => {
      // if this filing was already submitted (eg, user came back from Pay), go to dashboard
      if (this.navigateToDashboardIfNotDraft(filing)) return

      // verify data
      if (!filing) throw new Error('Missing filing')
      if (!filing.header) throw new Error('Missing header')
      if (!filing.business) throw new Error('Missing business')
      if (!filing.consentContinuationOut) throw new Error('Missing consent continuation out object')
      if (filing.header.name !== FilingTypes.CONSENT_CONTINUATION_OUT) throw new Error('Invalid filing type')
      if (filing.header.status !== FilingStatus.DRAFT) throw new Error('Invalid filing status')
      if (filing.business.identifier !== this.getIdentifier) throw new Error('Invalid business identifier')
      if (filing.business.legalName !== this.getLegalName) throw new Error('Invalid business legal name')

      // load Certified By (but not Date)
      this.certifiedBy = filing.header.certifiedBy

      // restore Transactional Folio Number
      if (filing.header.isTransactionalFolioNumber && filing.header.folioNumber) {
        this.setTransactionalFolioNumber(filing.header.folioNumber)
      }

      // load Staff Payment properties
      if (filing.header.routingSlipNumber) {
        this.staffPaymentData = {
          option: StaffPaymentOptions.FAS,
          routingSlipNumber: filing.header.routingSlipNumber,
          isPriority: filing.header.priority
        } as StaffPaymentIF
      } else if (filing.header.bcolAccountNumber) {
        this.staffPaymentData = {
          option: StaffPaymentOptions.BCOL,
          bcolAccountNumber: filing.header.bcolAccountNumber,
          datNumber: filing.header.datNumber,
          folioNumber: filing.header.folioNumber,
          isPriority: filing.header.priority
        } as StaffPaymentIF
      } else if (filing.header.waiveFees) {
        this.staffPaymentData = {
          option: StaffPaymentOptions.NO_FEE
        } as StaffPaymentIF
      } else {
        this.staffPaymentData = {
          option: StaffPaymentOptions.NONE
        } as StaffPaymentIF
      }

      const courtOrder = filing.consentContinuationOut.courtOrder
      if (courtOrder) {
        this.fileNumber = courtOrder.fileNumber
        this.hasPlanOfArrangement = EnumUtilities.isEffectOfOrderPlanOfArrangement(courtOrder.effectOfOrder)
      }

      const foreignJurisdiction = filing.consentContinuationOut.foreignJurisdiction
      if (foreignJurisdiction) {
        this.draftCountry = foreignJurisdiction.country
        this.draftRegion = foreignJurisdiction.region
      }

      const details = filing.consentContinuationOut.details
      if (details) {
        this.detail = details
      }

      if (filing.header.documentOptionalEmail) {
        this.documentOptionalEmail = filing.header.documentOptionalEmail
      }
    }).catch(error => {
      // eslint-disable-next-line no-console
      console.log('fetchDraftFiling() error =', error)
      this.resumeErrorDialog = true
    })
  }

  onTransactionalFolioNumberChange (newFolioNumber: string): void {
    this.setTransactionalFolioNumber(newFolioNumber)
  }

  /**
   * Called when user clicks Save button
   * or when user retries from Save Error dialog.
   */
  async onClickSave (): Promise<void> {
    // prevent double saving
    if (this.busySaving) return

    this.saving = true

    // save draft filing
    this.savedFiling = await this.saveFiling(true).catch(error => {
      this.saveErrorReason = SaveErrorReasons.SAVE
      // try to return filing (which may exist depending on save error)
      return error?.response?.data?.filing || null
    })

    const filingId = +this.savedFiling?.header?.filingId || 0
    if (filingId > 0) {
      // save filing ID for possible future updates
      this.filingId = filingId
    }

    // if there was no error, finish save process now
    // otherwise, dialog may finish this later
    if (!this.saveErrorReason) this.onClickSaveFinish()

    this.saving = false
  }

  onClickSaveFinish (): void {
    // safety check
    if (this.filingId > 0) {
      // changes were saved, so clear flag
      this.haveChanges = false
    } else {
      // eslint-disable-next-line no-console
      console.log('onClickSaveFinish(): invalid filing ID, filing =', null)
    }
  }

  /**
   * Called when user clicks Save and Resume later button
   * or when user retries from Save Error dialog.
   */
  async onClickSaveResume (): Promise<void> {
    // prevent double saving
    if (this.busySaving) return

    this.savingResuming = true

    // save draft filing
    this.savedFiling = await this.saveFiling(true).catch(error => {
      this.saveErrorReason = SaveErrorReasons.SAVE_RESUME
      // try to return filing (which may exist depending on save error)
      return error?.response?.data?.filing || null
    })

    const filingId = +this.savedFiling?.header?.filingId || 0
    if (filingId > 0) {
      // save filing ID for possible future updates
      this.filingId = filingId
    }

    // if there was no error, finish save-resume process now
    // otherwise, dialog may finish this later
    if (!this.saveErrorReason) this.onClickSaveResumeFinish()

    this.savingResuming = false
  }

  onClickSaveResumeFinish (): void {
    // safety check
    if (this.filingId > 0) {
      // changes were saved, so clear flag
      this.haveChanges = false
      // changes were saved, so go to dashboard
      this.goToDashboard(true)
    } else {
      // eslint-disable-next-line no-console
      console.log('onClickSaveResumeFinish(): invalid filing ID, filing =', null)
    }
  }

  /**
   * Called when user clicks File and Pay button
   * or when user retries from Save Error dialog
   * or when user submits from Staff Payment dialog.
   */
  async onClickFilePay (fromStaffPayment = false): Promise<void> {
    // if there is an invalid component, scroll to it
    if (!this.isPageValid) {
      this.showErrors = true
      if (!this.certifyFormValid && !this.isBaseCompany) {
        // Show error message of legal name text field if invalid (not applicable for corporations)
        this.$refs.certifyRef.$refs.certifyTextfieldRef.error = true
      }
      await this.validateAndScroll(this.validFlags, this.validComponents)
      return
    }

    // prevent double saving
    if (this.busySaving) return

    // if this is a user with STAFF_PAYMENT permissions clicking File and Pay (not Submit)
    // then detour via Staff Payment dialog
    if (IsAuthorized(AuthorizedActions.STAFF_PAYMENT) && !fromStaffPayment) {
      this.staffPaymentDialog = true
      return
    }

    this.filingPaying = true

    // save final filing (not draft)
    this.savedFiling = await this.saveFiling(false).catch(error => {
      if (error?.response?.status === StatusCodes.PAYMENT_REQUIRED) {
        // changes were saved if a 402 is received, so clear flag
        this.haveChanges = false
        // display payment error dialog
        this.paymentErrorDialog = true
        // try to return filing (which should exist in this case)
        return error?.response?.data?.filing || null
      } else {
        this.saveErrorReason = SaveErrorReasons.FILE_PAY
        // try to return filing (which may exist depending on save error)
        return error?.response?.data?.filing || null
      }
    })

    const filingId = +this.savedFiling?.header?.filingId || 0
    if (filingId > 0) {
      // save filing ID for possible future updates
      this.filingId = filingId
    }

    // if there were no errors, finish file-pay process now
    // otherwise, dialogs may finish this later
    if (!this.paymentErrorDialog && !this.saveErrorReason) this.onClickFilePayFinish()

    this.filingPaying = false
  }

  onClickFilePayFinish (): void {
    // safety check
    if (this.filingId > 0) {
      // changes were saved, so clear flag
      this.haveChanges = false

      const isPaymentActionRequired = Boolean(this.savedFiling.header.isPaymentActionRequired)

      // if payment action is required, navigate to Pay URL
      if (isPaymentActionRequired) {
        const paymentToken = this.savedFiling.header.paymentToken
        const returnUrl = encodeURIComponent(this.baseUrl + '?filing_id=' + this.filingId)
        const payUrl = this.getAuthWebUrl + 'makepayment/' + paymentToken + '/' + returnUrl
        // assume Pay URL is always reachable
        // otherwise, user will have to retry payment later
        this.navigateToPayment(payUrl, this.filingId)
      } else {
        // route to dashboard with filing id parameter
        this.navigateToBusinessDashboard(this.getIdentifier, this.filingId)
      }
    } else {
      // eslint-disable-next-line no-console
      console.log('onClickFilePayFinish(): invalid filing ID, filing =', null)
    }
  }

  /** Builds and saves the filing. NB: Caller needs to catch exceptions. */
  async saveFiling (isDraft): Promise<any> {
    this.saveErrors = []
    this.saveWarnings = []

    // if this is a new filing, ensure there are no pending tasks
    if (this.filingId === 0) {
      const hasPendingTasks = await BusinessServices.hasPendingTasks(this.getIdentifier)
        .catch(() => {
          this.saveErrors = [{ error: 'Unable to check server for pending tasks.' }]
          throw new Error()
        })

      if (hasPendingTasks) {
        this.saveErrors = [
          { error: 'Another draft filing already exists. Please complete it before creating a new filing.' }
        ]
        throw new Error()
      }
    }

    const header: any = {
      header: {
        name: FilingTypes.CONSENT_CONTINUATION_OUT,
        certifiedBy: this.certifiedBy || undefined,
        email: this.getBusinessEmail || undefined,
        date: this.getCurrentDate, // NB: API will reassign this date according to its clock
        folioNumber: this.getTransactionalFolioNumber || this.getFolioNumber || undefined,
        isTransactionalFolioNumber: !!this.getTransactionalFolioNumber,
        ...(this.isBaseCompany ? { authorizationReceived: this.isCertified } : {})
      }
    }

    if (this.documentOptionalEmail !== '') {
      header.header.documentOptionalEmail = this.documentOptionalEmail
    }

    switch (this.staffPaymentData.option) {
      case StaffPaymentOptions.FAS:
        header.header['routingSlipNumber'] = this.staffPaymentData.routingSlipNumber
        header.header['priority'] = this.staffPaymentData.isPriority
        break

      case StaffPaymentOptions.BCOL:
        header.header['bcolAccountNumber'] = this.staffPaymentData.bcolAccountNumber
        header.header['datNumber'] = this.staffPaymentData.datNumber
        header.header['folioNumber'] = this.staffPaymentData.folioNumber
        header.header['priority'] = this.staffPaymentData.isPriority
        break

      case StaffPaymentOptions.NO_FEE:
        header.header['waiveFees'] = true
        break

      case StaffPaymentOptions.NONE: // should never happen
        break
    }

    const business: any = {
      business: {
        foundingDate: this.dateToApi(this.getFoundingDate),
        identifier: this.getIdentifier,
        legalName: this.getLegalName,
        legalType: this.getLegalType
      }
    }

    const data: any = {
      consentContinuationOut: {
        foreignJurisdiction: {
          country: this.selectedCountry,
          region: this.selectedRegion
        }
      }
    }

    if (this.detail !== '') {
      data.consentContinuationOut.details = this.detail
    }

    if (this.fileNumber !== '') {
      data.consentContinuationOut.courtOrder = {
        fileNumber: this.fileNumber,
        effectOfOrder: (this.hasPlanOfArrangement ? EffectOfOrderTypes.PLAN_OF_ARRANGEMENT : '') as string
      }
    }

    // build filing
    const filing = Object.assign({}, header, business, data)
    try {
      let ret
      if (this.filingId > 0) {
        // we have a filing id, so update an existing filing
        ret = await BusinessServices.updateFiling(this.getIdentifier, filing, this.filingId, isDraft)
      } else {
        // filing id is 0, so create a new filing
        ret = await BusinessServices.createFiling(this.getIdentifier, filing, isDraft)
      }
      return ret
    } catch (error: any) {
      // save errors or warnings, if any
      this.saveErrors = error?.response?.data?.errors || []
      this.saveWarnings = error?.response?.data?.warnings || []
      throw error
    }
  }

  /**
   * Routes to dashboard if there are no outstanding changes,
   * else prompts user before routing.
   */
  goToDashboard (force = false): void {
    // check if there are no data changes
    if (!this.haveChanges || force) {
      // route to dashboard
      this.navigateToBusinessDashboard(this.getIdentifier)
      return
    }

    // open confirmation dialog and wait for response
    this.$refs.confirm.open(
      'Unsaved Changes',
      'You have unsaved changes in your Consent to Continue Out. Do you want to exit your filing?',
      {
        width: '45rem',
        persistent: true,
        yes: 'Return to my filing',
        no: null,
        cancel: 'Exit without saving'
      }
    ).then(() => {
      // if we get here, Yes was clicked
      // nothing to do
    }).catch(() => {
      // if we get here, Cancel was clicked
      // ignore changes
      this.haveChanges = false
      // route to dashboard
      this.navigateToBusinessDashboard(this.getIdentifier)
    })
  }

  /** Handles Exit event from Payment Error dialog. */
  onPaymentErrorDialogExit (): void {
    if (IsAuthorized(AuthorizedActions.STAFF_PAYMENT)) {
      // close Payment Error dialog -- this
      // leaves user on Staff Payment dialog
      this.paymentErrorDialog = false
    } else {
      // close the dialog and go to dashboard --
      // user will have to retry payment from there
      this.paymentErrorDialog = false
      this.goToDashboard(true)
    }
  }

  /** Handles Retry events from Save Error dialog. */
  async onSaveErrorDialogRetry (): Promise<void> {
    switch (this.saveErrorReason) {
      case SaveErrorReasons.SAVE:
        // close the dialog and retry save
        this.saveErrorReason = null
        await this.onClickSave()
        break
      case SaveErrorReasons.SAVE_RESUME:
        // close the dialog and retry save-resume
        this.saveErrorReason = null
        await this.onClickSaveResume()
        break
      case SaveErrorReasons.FILE_PAY:
        // close the dialog and retry file-pay
        this.saveErrorReason = null
        if (IsAuthorized(AuthorizedActions.STAFF_PAYMENT)) await this.onClickFilePay(true)
        else await this.onClickFilePay()
        break
    }
  }

  /** Handles Okay events from Save Error dialog. */
  onSaveErrorDialogOkay (): void {
    switch (this.saveErrorReason) {
      case SaveErrorReasons.SAVE:
        // close the dialog and finish save process
        this.saveErrorReason = null
        this.onClickSaveFinish()
        break
      case SaveErrorReasons.SAVE_RESUME:
        // close the dialog and finish save-resume process
        this.saveErrorReason = null
        this.onClickSaveResumeFinish()
        break
      case SaveErrorReasons.FILE_PAY:
        // close the dialog and finish file-pay process
        this.saveErrorReason = null
        this.onClickFilePayFinish()
        break
    }
  }

  /** Array of valid components. Must match validFlags. */
  readonly validComponents = [
    'detail-section',
    'foreign-jurisdiction-section',
    'document-delivery-section',
    'confirm-completion-party-section',
    'certify-form-section',
    'court-order-section',
    'folio-number-section'
  ]

  /** Object of valid flags. Must match validComponents. */
  get validFlags (): object {
    return {
      detail: this.detailValid,
      foreignJurisdiction: this.foreignJurisdictionValid,
      documentDelivery: this.documentDeliveryValid,
      confirmCompletionParty: this.isCertified &&
        (!IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) || !!this.certifiedBy),
      certifyForm: this.certifyFormValid,
      courtOrder: this.courtOrderValid,
      folioNumber: this.folioNumberValid
    }
  }

  @Watch('isCertified')
  @Watch('isCertifyChecked')
  @Watch('certifyFormValid')
  @Watch('courtOrderValid')
  @Watch('detail')
  @Watch('documentDeliveryValid')
  @Watch('foreignJurisdictionValid')
  @Watch('folioNumberValid')
  onHaveChanges (): void {
    this.haveChanges = true
  }

  @Watch('staffPaymentData')
  onStaffPaymentDataChanged (val: StaffPaymentIF): void {
    const waiveFees = (val.option === StaffPaymentOptions.NO_FEE)

    // add Waive Fees flag to all filing codes
    this.updateFilingData('add', FilingCodes.CONSENT_CONTINUATION_OUT, val.isPriority, waiveFees)

    this.haveChanges = true
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/styles/theme.scss';

#consent-continuation-out {
  /* Set "header-counter" to 0 */
  counter-reset: header-counter;
}

#consent-continuation-out ::v-deep(section) h2::before {
  counter-increment: header-counter;
  content: counter(header-counter) '. ';
}

article {
  .v-card {
    line-height: 1.2rem;
    font-size: $px-14;
  }
}

header p,
section p {
  color: $gray7;
}

section + section {
  margin-top: 3rem;
}

h1 {
  margin-bottom: 1.25rem;
  line-height: 2rem;
  letter-spacing: -0.01rem;
}

h2 {
  margin-bottom: 0.25rem;
  margin-top: 3rem;
  font-size: 1.125rem;
}

// Save & Filing Buttons
#consent-buttons-container {
  padding-top: 2rem;
  border-top: 1px solid $gray5;

  .buttons-left {
    width: 50%;
  }

  .buttons-right {
    margin-left: auto;
  }

  .v-btn + .v-btn {
    margin-left: 0.5rem;
  }

  #consent-cancel-btn {
    margin-left: 0.5rem;
  }
}

.bg-certify {
  background-color: $gray1;
}

.title-label {
  color: $gray9;
  font-weight: bold;
  font-size: $px-16;
}

.correction-alert.v-alert {
  background-color: $BCgovGold0 !important;
  border-radius: 4px !important;
  padding: 16px 20px !important;

  ::v-deep .v-alert__icon.v-icon {
    font-size: 18px !important;
    margin-right: 6px;
    transform: translateY(-3px);
  }
}

.alertMsg {
  font-size: $px-14;
  color: $gray7;
  margin-bottom: 0;
}

// Fix font size and color to stay consistent.
:deep() {
  #document-delivery, #court-order-label, #poa-label {
    font-size: $px-14;
  }

  .certify-clause, .certify-stmt, .grey-text {
    color: $gray7;
  }

  #confirm-completion-party-section {
    .v-input--checkbox {
      align-items: flex-start;

      .v-input__slot {
        align-items: flex-start;
      }

      .v-input--selection-controls__input {
        margin-top: 2px;
      }

      // Only the checkbox square turns red on error, not the label text
      &.error--text .v-label {
        color: $gray9 !important;
      }
    }
  }

  .invalid-certify:not(.prevent-red-text) {
    .certify-stmt, .title-label {
      color: $app-red;
    }
  }
  .invalid-foreign-jurisdiction {
    .title-label {
      color: $app-red;
    }
  }
}
</style>
