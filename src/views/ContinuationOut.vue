<template>
  <div id="continuation-out">
    <ConfirmDialog
      ref="confirm"
      attach="#continuation-out"
    />

    <ResumeErrorDialog
      attach="#continuation-out"
      :dialog="resumeErrorDialog"
      @exit="goToDashboard(true)"
    />

    <SaveErrorDialog
      attach="#continuation-out"
      filingName="Continuation Out"
      :dialog="!!saveErrorReason"
      :disableRetry="busySaving"
      :errors="saveErrors"
      :warnings="saveWarnings"
      @exit="saveErrorReason=null"
      @retry="onSaveErrorDialogRetry()"
      @okay="onSaveErrorDialogOkay()"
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
      id="continue-out-container"
      class="view-container"
    >
      <v-row>
        <v-col
          cols="12"
          lg="9"
        >
          <article id="continue-out-article">
            <!-- Page Title -->
            <header>
              <h1 id="continue-out-header">
                Continuation Out
              </h1>
            </header>

            <!-- Expired Consent to Continue Out Warning -->
            <v-alert
              v-if="isConsentExpired"
              type="warning"
              outlined
              icon="mdi-alert"
              class="expired-consent-alert"
            >
              <p class="alertMsg">
                <strong>Expired Consent to Continue Out:</strong> The consent to Continue Out you have chosen
                is expired. Manager Approval is required to submit this Continuation Out.
              </p>
            </v-alert>

            <!-- Date of Continuation Out -->
            <section>
              <header>
                <h2>Date of Continuation Out</h2>
              </header>
              <div
                id="effective-date-section"
                :class="{ 'invalid-section': (!effectiveDateValid || !dateAuthorizationValid) && showErrors }"
              >
                <v-card flat>
                  <EffectiveDate
                    ref="effectiveDateRef"
                    :class="{ 'invalid-component': !effectiveDateValid && showErrors }"
                    class="pt-6 px-4"
                    effectiveDateLabel="Date"
                    :initialEffectiveDate="initialEffectiveDate"
                    :validateForm="showErrors"
                    :showAuthorizationError="!dateAuthorizationValid && showErrors"
                    @update:effectiveDate="effectiveDate=$event"
                    @valid="effectiveDateValid=$event"
                  />

                  <v-row
                    v-if="showDateAuthorization"
                    no-gutters
                    class="px-4"
                  >
                    <v-col
                      cols="12"
                      sm="3"
                    />
                    <v-col
                      cols="12"
                      sm="8"
                    >
                      <v-alert
                        type="warning"
                        text
                        icon="mdi-alert"
                        class="mismatch-alert"
                      >
                        <span class="alertMsg">
                          This date does not match the dates in the Consent to Continue Out and requires manager
                          approval.
                        </span>
                      </v-alert>
                      <v-checkbox
                        v-model="dateAuthorizationCheckbox"
                        :error="!dateAuthorizationValid && showErrors"
                        class="checkbox-error"
                        hide-details
                        label="I have manager approval for this Continuation Out effective date"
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
              </header>
              <div
                id="jurisdiction-information-section"
                :class="{ 'invalid-section':
                  (!foreignJurisdictionValid || !jurisdictionAuthorizationValid) && showErrors }"
              >
                <v-card flat>
                  <ForeignJurisdiction
                    ref="foreignJurisdictionRef"
                    :class="{ 'invalid-component': !foreignJurisdictionValid && showErrors }"
                    class="pt-6 px-4"
                    :draftCountry="initialCountry"
                    :draftRegion="initialRegion"
                    :validateForm="showErrors"
                    :showAuthorizationError="!jurisdictionAuthorizationValid && showErrors"
                    @update:country="selectedCountry=$event"
                    @update:region="selectedRegion=$event"
                    @valid="foreignJurisdictionValid=$event"
                  />

                  <!-- shown when selected jurisdiction doesn't match the consent filing's jurisdiction -->
                  <v-row
                    v-if="showJurisdictionAuthorization"
                    no-gutters
                    class="px-4"
                  >
                    <v-col
                      cols="12"
                      sm="3"
                    />
                    <v-col
                      cols="12"
                      sm="8"
                    >
                      <v-alert
                        v-if="showJurisdictionAuthorization"
                        type="warning"
                        text
                        icon="mdi-alert"
                        class="mismatch-alert"
                      >
                        <span class="alertMsg">
                          This jurisdiction does not match the jurisdiction in the Consent to Continue Out and
                          requires manager approval.
                        </span>
                      </v-alert>
                      <v-checkbox
                        v-if="showJurisdictionAuthorization"
                        v-model="jurisdictionAuthorizationCheckbox"
                        :error="!jurisdictionAuthorizationValid && showErrors"
                        class="checkbox-error"
                        hide-details
                        label="I have manager approval for this Continuation Out jurisdiction"
                      />
                    </v-col>
                  </v-row>
                </v-card>
              </div>
            </section>

            <!-- Business Information -->
            <section>
              <header>
                <h2>Business Information</h2>
              </header>
              <div
                id="business-information-section"
                :class="{ 'invalid-section': !businessNameValid && showErrors }"
              >
                <BusinessNameForeign
                  ref="businessNameForeignRef"
                  :class="{ 'invalid-component': !businessNameValid && showErrors }"
                  class="pt-6 px-4"
                  :draftBusinessName="initialBusinessName"
                  :validateForm="showErrors"
                  @update:businessName="businessName=$event"
                  @valid="businessNameValid=$event"
                />
              </div>
            </section>

            <!-- Documents Upload -->
            <section>
              <header>
                <h2>Documents Upload</h2>
              </header>
              <div
                id="document-upload-section"
                :class="{ 'invalid-section': !documentUploadValid && showErrors }"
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
                      <strong :class="{ 'app-red': !documentUploadValid && showErrors }">Upload a File</strong>
                    </v-col>
                    <v-col
                      cols="12"
                      sm="9"
                    >
                      <p class="mb-1 grey-text">
                        Upload any supporting documents confirming this continuation out.
                      </p>
                      <ul class="ml-2 mb-4 grey-text">
                        <li>Use a white background and a legible font with contrasting font colour</li>
                        <li>PDF file type (maximum {{ MAX_FILE_SIZE }} MB file size)</li>
                        <li>Maximum {{ MAX_FILES }} files</li>
                      </ul>
                      <FileUploadPdf
                        ref="fileUploadRef"
                        :maxFiles="MAX_FILES"
                        :files.sync="files"
                        :fileKeys.sync="fileKeys"
                        :isRequired="true"
                        :maxSize="MAX_FILE_SIZE"
                        :pageSize="PageSizes.LETTER_PORTRAIT"
                        :userId="getUserInfo?.keycloakGuid"
                        :filingType="FilingTypes.CONTINUATION_OUT"
                        :entityType="getLegalType"
                        :documentType="DocumentTypes.CONTINUATION_OUT"
                        :businessIdentifier="getIdentifier"
                        :filingId="filingId"
                      />
                    </v-col>
                  </v-row>
                </v-card>
              </div>
            </section>

            <!-- Detail -->
            <section>
              <header>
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
                      <strong :class="{ 'app-red': !detailValid && showErrors }">Continuation Out Detail</strong>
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

            <!-- Documents Delivery -->
            <section>
              <header>
                <h2>Document Delivery</h2>
                <p class="grey-text">
                  Copies of the continue out documents will be sent to the email addresses listed below.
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
                    :editableCompletingParty="IsAuthorized(AuthorizedActions.EDITABLE_COMPLETING_PARTY)"
                    :contactValue="getBusinessEmail"
                    contactLabel="Business Office"
                    :documentOptionalEmail="documentOptionalEmail"
                    @update:optionalEmail="documentOptionalEmail=$event"
                    @valid="documentDeliveryValid=$event"
                  />
                </v-card>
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
                            <p class="mb-3">
                              I, <strong>{{ certifiedBy || (IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE)
                                ? '[Legal name of completing party]' : getUserFullName) }}</strong>,
                              confirm that the laws of the foreign jurisdiction to which the continued corporation
                              will be subject provide, in effect, for the following:
                            </p>
                            <ul class="ml-4">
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
                  :class="{ 'invalid-component': !certifyFormValid && showErrors }"
                  :entityDisplay="displayName()"
                  :message="certifyText(FilingCodes.CONTINUATION_OUT)"
                  :showLegalName="false"
                  authorizationMode="completing-party"
                  :validateForm="showErrors"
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
              relative-element-selector="#continue-out-article"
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
      id="continue-out-buttons-container"
      class="list-item"
    >
      <div class="buttons-left">
        <v-btn
          id="continue-out-save-btn"
          large
          :disabled="busySaving || !IsAuthorized(AuthorizedActions.SAVE_DRAFT)"
          :loading="saving"
          @click="onClickSave()"
        >
          <span>Save</span>
        </v-btn>
        <v-btn
          id="continue-out-save-resume-btn"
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
                id="continue-out-file-pay-btn"
                color="primary"
                large
                class="mr-2"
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
          id="continue-out-cancel-btn"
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
import { Getter } from 'pinia-class'
import { StatusCodes } from 'http-status-codes'
import { IsAuthorized } from '@/utils'
import SbcFeeSummary from 'sbc-common-components/src/components/SbcFeeSummary.vue'
import { BusinessNameForeign, Certify, DetailComment, EffectiveDate, FileUploadPdf, ForeignJurisdiction }
  from '@/components/common'
import { ConfirmDialog, ResumeErrorDialog, SaveErrorDialog }
  from '@/components/dialogs'
import { CommonMixin, DateMixin, FilingMixin, ResourceLookupMixin } from '@/mixins'
import { BusinessServices, EnumUtilities } from '@/services'
import { AuthorizedActions, DocumentTypes, EffectOfOrderTypes, FilingStatus, PageSizes, SaveErrorReasons }
  from '@/enums'
import { FilingCodes, FilingTypes } from '@bcrs-shared-components/enums'
import { ConfirmDialogType, UserInfoIF } from '@/interfaces'
import { CourtOrderPoa } from '@bcrs-shared-components/court-order-poa'
import { DocumentDelivery } from '@bcrs-shared-components/document-delivery'
import { useBusinessStore, useConfigurationStore, useRootStore } from '@/stores'

@Component({
  components: {
    BusinessNameForeign,
    Certify,
    ConfirmDialog,
    CourtOrderPoa,
    DetailComment,
    DocumentDelivery,
    EffectiveDate,
    FileUploadPdf,
    ForeignJurisdiction,
    ResumeErrorDialog,
    SaveErrorDialog,
    SbcFeeSummary
  }
})
export default class ContinuationOut extends Mixins(CommonMixin, DateMixin, FilingMixin, ResourceLookupMixin) {
  // Refs
  $refs!: {
    businessNameForeignRef: BusinessNameForeign,
    confirm: ConfirmDialogType,
    certifyRef: Certify,
    effectiveDateRef: EffectiveDate,
    fileUploadRef: FileUploadPdf,
    foreignJurisdictionRef: ForeignJurisdiction,
  }

  @Getter(useConfigurationStore) getAuthWebUrl!: string
  @Getter(useRootStore) getBusinessEmail!: string
  @Getter(useConfigurationStore) getBusinessApiUrl!: string
  @Getter(useBusinessStore) getLegalName!: string
  @Getter(useConfigurationStore) getPayApiUrl!: string
  @Getter(useRootStore) getUserInfo!: UserInfoIF

  // enum for template
  readonly FilingCodes = FilingCodes
  readonly AuthorizedActions = AuthorizedActions
  readonly IsAuthorized = IsAuthorized

  // variables for EffectiveDate component
  initialEffectiveDate = ''
  effectiveDate = ''
  effectiveDateValid = false

  // variables for ForeignJurisdiction component
  initialCountry = ''
  initialRegion = ''
  selectedCountry = ''
  selectedRegion = ''
  foreignJurisdictionValid = false

  // variables for BusinessNameForeign component
  initialBusinessName = ''
  businessName = ''
  businessNameValid = false

  // variables for FileUploadPdf component (multi-file mode)
  readonly MAX_FILE_SIZE = 30 // in MB
  readonly MAX_FILES = 5
  readonly PageSizes = PageSizes
  readonly FilingTypes = FilingTypes
  readonly DocumentTypes = DocumentTypes
  files: File[] = [] // uploaded document file objects
  fileKeys: string[] = [] // uploaded document file keys
  documentUploadValid = false

  // variables for DetailComment component
  detail = ''
  detailValid = true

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

  // variables for Document Delivery component
  documentDeliveryValid = true
  documentOptionalEmail = ''

  // variables for the source Consent to Continue Out filing (used to prepopulate
  // jurisdiction and to validate the effective date/jurisdiction against its consent)
  consentContinuationOutFilingId = 0
  isConsentExpired = false
  consentValidFromDate = ''
  consentValidToDate = ''
  consentJurisdictionCountry = ''
  consentJurisdictionRegion = ''

  // variables for manager-approval authorization checkboxes (required when the
  // effective date or jurisdiction don't match the Consent to Continue Out filing)
  dateAuthorizationCheckbox = false
  jurisdictionAuthorizationCheckbox = false

  // variables for displaying dialogs
  resumeErrorDialog = false
  saveErrorReason: SaveErrorReasons = null

  // other variables
  totalFee = 0
  dataLoaded = false
  loadingMessage = ''
  filingId = 0 // id of this Continuation Out filing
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
    return (!this.dataLoaded && !this.saveErrorReason)
  }

  /** The Base URL string. */
  get baseUrl (): string {
    return sessionStorage.getItem('BASE_URL')
  }

  /** True if the effective date doesn't fall within the consent filing's valid date range. */
  get isDateMismatch (): boolean {
    if (!this.effectiveDate || !this.consentValidFromDate || !this.consentValidToDate) {
      return false
    }

    return (this.effectiveDate < this.consentValidFromDate || this.effectiveDate > this.consentValidToDate)
  }

  /** True if the selected jurisdiction doesn't match the consent filing's jurisdiction. */
  get isJurisdictionMismatch (): boolean {
    if (!this.selectedCountry || !this.consentJurisdictionCountry) {
      return false
    }
    if (this.selectedCountry !== this.consentJurisdictionCountry) {
      return true
    }
    return !!this.consentJurisdictionRegion && this.selectedRegion !== this.consentJurisdictionRegion
  }

  /** True if the date authorization alert should be shown. */
  get showDateAuthorization (): boolean {
    return this.isDateMismatch
  }

  /** True if the jurisdiction authorization alert should be shown. */
  get showJurisdictionAuthorization (): boolean {
    return this.isJurisdictionMismatch
  }

  /** True if date authorization isn't required, or is required and checked. */
  get dateAuthorizationValid (): boolean {
    return !this.showDateAuthorization || this.dateAuthorizationCheckbox
  }

  /** True if jurisdiction authorization isn't required, or is required and checked. */
  get jurisdictionAuthorizationValid (): boolean {
    return !this.showJurisdictionAuthorization || this.jurisdictionAuthorizationCheckbox
  }

  /** True if page is valid, else False. */
  get isPageValid (): boolean {
    const staffNameValid = !IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) || !!this.certifiedBy
    return (
      this.isCertified &&
      staffNameValid &&
      this.certifyFormValid &&
      this.effectiveDateValid &&
      this.foreignJurisdictionValid &&
      this.businessNameValid &&
      this.documentUploadValid &&
      this.detailValid &&
      this.documentDeliveryValid &&
      this.courtOrderValid &&
      this.dateAuthorizationValid &&
      this.jurisdictionAuthorizationValid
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
    // Safety check to make sure user had proper permissions to file the Continuation Out.
    if (!IsAuthorized(AuthorizedActions.STAFF_FILINGS)) {
      this.resumeErrorDialog = true
      throw new Error('This is a Staff only Filing.')
    }

    // init
    this.setFilingData([])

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

    // id of the Consent to Continue Out filing that authorized this Continuation Out
    this.consentContinuationOutFilingId = +this.$route.query.consentContinuationOutFilingId || 0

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
      this.loadingMessage = 'Resuming Your Continuation Out'
    } else {
      this.loadingMessage = 'Preparing Your Continuation Out'
    }

    // fetch draft (which may overwrite some properties)
    if (this.filingId > 0) {
      await this.fetchDraftFiling()
    } else if (this.consentContinuationOutFilingId > 0) {
      // only prepopulate from the consent filing on a fresh filing
      await this.fetchConsentContinuationOutFiling()
    }

    this.dataLoaded = true

    // Pre-populate certifiedBy with the logged in user's name if no permission for blank certificate.
    if (!IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) && this.getUserInfo && !this.certifiedBy) {
      this.certifiedBy = this.getUserInfo.firstname + ' ' + this.getUserInfo.lastname
    }

    // always include continue out code
    // clear Priority flag and set the Waive Fees flag to true
    this.updateFilingData('add', FilingCodes.CONTINUATION_OUT, undefined, true)
  }

  /** Called just before this component is destroyed. */
  beforeDestroy (): void {
    // remove event handler
    window.onbeforeunload = null
  }

  /** Verifies the draft continuation out filing. NB: throws on invalid data. */
  verifyDraftFiling (filing: any): void {
    if (!filing) throw new Error('Missing filing')
    if (!filing.header) throw new Error('Missing header')
    if (!filing.business) throw new Error('Missing business')
    if (!filing.continuationOut) throw new Error('Missing continuation out object')
    if (filing.header.name !== FilingTypes.CONTINUATION_OUT) throw new Error('Invalid filing type')
    if (filing.header.status !== FilingStatus.DRAFT) throw new Error('Invalid filing status')
    if (filing.business.identifier !== this.getIdentifier) throw new Error('Invalid business identifier')
    if (filing.business.legalName !== this.getLegalName) throw new Error('Invalid business legal name')
  }

  /** Fetches the draft continuation out filing. */
  async fetchDraftFiling (): Promise<void> {
    const url = `${this.getBusinessApiUrl}businesses/${this.getIdentifier}/filings/${this.filingId}`
    await BusinessServices.fetchFiling(url).then(filing => {
      // if this filing was already submitted (eg, user came back from Pay), go to dashboard
      if (this.navigateToDashboardIfNotDraft(filing)) return

      // verify data
      this.verifyDraftFiling(filing)

      // load Certified By (but not Date)
      this.certifiedBy = filing.header.certifiedBy

      const courtOrder = filing.continuationOut.courtOrder
      if (courtOrder) {
        this.fileNumber = courtOrder.fileNumber
        this.hasPlanOfArrangement = EnumUtilities.isEffectOfOrderPlanOfArrangement(courtOrder.effectOfOrder)
      }

      const continuationOutDate = filing.continuationOut.continuationOutDate
      if (continuationOutDate) {
        this.initialEffectiveDate = continuationOutDate
      }

      const foreignJurisdiction = filing.continuationOut.foreignJurisdiction
      if (foreignJurisdiction) {
        this.initialCountry = foreignJurisdiction.country
        if (foreignJurisdiction.region) {
          this.initialRegion = foreignJurisdiction.region
        }
      }

      const legalName = filing.continuationOut.legalName
      if (legalName) {
        this.initialBusinessName = legalName
      }

      const details = filing.continuationOut.details
      if (details) {
        this.detail = details
      }

      // NB: uploaded documents are not restored on draft resume (the File objects cannot be
      // reconstructed from the stored file keys), so the user must re-add them. FUTURE: support this.

      if (filing.header.documentOptionalEmail) {
        this.documentOptionalEmail = filing.header.documentOptionalEmail
      }
    }).catch(error => {
      // eslint-disable-next-line no-console
      console.log('fetchDraftFiling() error =', error)
      this.resumeErrorDialog = true
    })
  }

  /**
   * Fetches the source Consent to Continue Out filing to prepopulate jurisdiction and to
   * determine the valid effective-date range.
   */
  async fetchConsentContinuationOutFiling (): Promise<void> {
    const businessUrl = `${this.getBusinessApiUrl}businesses/${this.getIdentifier}`
    const url = `${businessUrl}/filings/${this.consentContinuationOutFilingId}`
    await BusinessServices.fetchFiling(url).then(filing => {
      const consentData = filing?.consentContinuationOut
      const header = filing?.header

      if (!consentData || !header) {
        // eslint-disable-next-line no-console
        console.log('fetchConsentContinuationOutFiling(): missing consentContinuationOut data')
        return
      }

      const foreignJurisdiction = consentData.foreignJurisdiction
      if (foreignJurisdiction?.country) {
        this.initialCountry = foreignJurisdiction.country
        this.consentJurisdictionCountry = foreignJurisdiction.country
        if (foreignJurisdiction.region) {
          this.initialRegion = foreignJurisdiction.region
          this.consentJurisdictionRegion = foreignJurisdiction.region
        }
      }

      if (header.effectiveDate) {
        const effectiveDate = this.apiToYyyyMmDd(header.effectiveDate)
        this.consentValidFromDate = effectiveDate

        const expiryDateObj = this.yyyyMmDdToDate(effectiveDate)
        expiryDateObj.setMonth(expiryDateObj.getMonth() + 6)
        this.consentValidToDate = this.apiToYyyyMmDd(this.dateToApi(expiryDateObj))

        this.isConsentExpired = (this.consentValidToDate < this.getCurrentDate)
      }
    }).catch(error => {
      // eslint-disable-next-line no-console
      console.log('fetchConsentContinuationOutFiling() error =', error)
    })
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
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async onClickFilePay (staffPayment = false): Promise<void> {
    // if there is an invalid component, scroll to it
    if (!this.isPageValid) {
      this.showErrors = true

      if (!this.certifyFormValid && !this.isBaseCompany) {
        // Show error message of legal name text field if invalid (not applicable for corporations)
        this.$refs.certifyRef.$refs.certifyTextfieldRef.error = true
      }

      if (!this.documentUploadValid) {
        // show the file upload component's error (eg, "File is required")
        this.$refs.fileUploadRef.validate()
      }

      await this.validateAndScroll(this.validFlags, this.validComponents)
      return
    }

    // prevent double saving
    if (this.busySaving) return

    this.filingPaying = true
    // save final filing (not draft)
    this.savedFiling = await this.saveFiling(false).catch(error => {
      if (error?.response?.status === StatusCodes.PAYMENT_REQUIRED) {
        // changes were saved if a 402 is received, so clear flag
        this.haveChanges = false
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
    if (!this.saveErrorReason) this.onClickFilePayFinish()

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
        name: FilingTypes.CONTINUATION_OUT,
        certifiedBy: this.isBaseCompany ? undefined : (this.certifiedBy || undefined),
        email: this.getBusinessEmail || undefined,
        date: this.getCurrentDate, // NB: API will reassign this date according to its clock
        ...(this.isBaseCompany ? { authorizationReceived: this.isCertified } : {})
      }
    }

    if (this.documentOptionalEmail !== '') {
      header.header.documentOptionalEmail = this.documentOptionalEmail
    }

    header.header['waiveFees'] = true

    const business: any = {
      business: {
        foundingDate: this.dateToApi(this.getFoundingDate),
        identifier: this.getIdentifier,
        legalName: this.getLegalName,
        legalType: this.getLegalType
      }
    }

    const data: any = {
      [FilingTypes.CONTINUATION_OUT]: {
        continuationOutDate: this.effectiveDate,
        foreignJurisdiction: {
          country: this.selectedCountry,
          region: this.selectedRegion
        },
        legalName: this.businessName
      }
    }

    if (this.fileKeys.length > 0) {
      data[FilingTypes.CONTINUATION_OUT].documents = this.files.map((file, i) => ({
        fileKey: this.fileKeys[i],
        fileName: file.name,
        fileLastModified: file.lastModified,
        fileSize: file.size
      }))
    }

    if (this.detail !== '') {
      data[FilingTypes.CONTINUATION_OUT].details = this.detail
    }

    if (this.fileNumber !== '') {
      data[FilingTypes.CONTINUATION_OUT].courtOrder = {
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
      'You have unsaved changes in your Continue Out. Do you want to exit your filing?',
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
    'effective-date-section',
    'jurisdiction-information-section',
    'business-information-section',
    'document-upload-section',
    'detail-section',
    'document-delivery-section',
    'confirm-completion-party-section',
    'certify-form-section',
    'court-order-section'
  ]

  /** Object of valid flags. Must match validComponents. */
  get validFlags (): object {
    return {
      effectiveDate: this.effectiveDateValid && this.dateAuthorizationValid,
      foreignJurisdiction: this.foreignJurisdictionValid && this.jurisdictionAuthorizationValid,
      businessInformation: this.businessNameValid,
      documentUpload: this.documentUploadValid,
      detail: this.detailValid,
      documentDelivery: this.documentDeliveryValid,
      confirmCompletionParty: this.isCertified &&
        (!IsAuthorized(AuthorizedActions.BLANK_CERTIFY_STATE) || !!this.certifiedBy),
      certifyForm: this.certifyFormValid,
      courtOrder: this.courtOrderValid
    }
  }

  /** Updates document upload validity (valid once at least one document has been uploaded). */
  @Watch('fileKeys')
  onFileKeysChanged (): void {
    this.documentUploadValid = this.fileKeys.length > 0
  }

  @Watch('effectiveDate')
  onEffectiveDateChanged (): void {
    this.dateAuthorizationCheckbox = false
  }

  @Watch('selectedCountry')
  @Watch('selectedRegion')
  onJurisdictionChanged (): void {
    this.jurisdictionAuthorizationCheckbox = false
  }

  @Watch('isCertified')
  @Watch('isCertifyChecked')
  @Watch('certifyFormValid')
  @Watch('courtOrderValid')
  @Watch('detail')
  @Watch('documentDeliveryValid')
  @Watch('files')
  @Watch('dateAuthorizationCheckbox')
  @Watch('jurisdictionAuthorizationCheckbox')
  onHaveChanges (): void {
    this.haveChanges = true
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/styles/theme.scss';

#continuation-out {
  /* Set "header-counter" to 0 */
  counter-reset: header-counter;
}

h2::before {
  /* Increment "header-counter" by 1 */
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
  margin-bottom: 1rem;
  margin-top: 3rem;
  font-size: 1.125rem;
}

// Save & Filing Buttons
#continue-out-buttons-container {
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
}

.alertMsg {
  font-size: $px-14;
  color: $gray7;
  margin-bottom: 0;
}

.bg-certify {
  background-color: $gray1;
}

.title-label {
  color: $gray9;
  font-weight: bold;
  font-size: $px-16;
}

// Fix font size and color to stay consistent.
:deep() {
  #document-delivery, #court-order-label, #poa-label {
    font-size: $px-14;
  }

  .certify-clause, .certify-stmt, .grey-text {
    color: $gray7;
  }

  .invalid-component:not(.prevent-red-text) {
    .certify-stmt, .title-label {
      color: $app-red;
    }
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

  .expired-consent-alert.v-alert {
    background-color: $BCgovGold0 !important;
    border-radius: 0 !important;
    padding: 22px 30px !important;

    .v-icon {
      font-size: 18px;
    }

    .v-alert__icon {
      margin-right: 8px;
    }
  }

  .mismatch-alert.v-alert {
    background-color: #FAF9F8 !important;
    border: none !important;
    padding: 22px 30px !important;

    &::before {
      opacity: 0 !important;
    }

    .v-icon {
      font-size: 18px;
    }

    .v-alert__icon {
      margin-right: 8px;
    }
  }

  .checkbox-error {
    margin-bottom: 2rem;

    label.v-label.error--text {
      color: $gray7 !important;
    }
  }
}
</style>
