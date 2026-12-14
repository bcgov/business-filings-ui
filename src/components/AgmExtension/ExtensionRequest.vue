<template>
  <VcardTemplate id="extension-request">
    <template #icon>
      mdi-calendar-range
    </template>

    <template #title>
      Extension Request
    </template>

    <template #content>
      <div
        class="px-6 py-7"
        :class="{ 'invalid-section': !firstSectionValid && showErrors }"
      >
        <!-- first AGM? -->
        <v-row
          v-if="!is30MonthsAfterIncorp"
          no-gutters
        >
          <v-col
            cols="12"
            sm="3"
          >
            <strong>Is this the first AGM?</strong>
          </v-col>
          <v-col
            cols="12"
            sm="9"
          >
            <v-radio-group
              id="first-agm-radio-group"
              v-model="data.isFirstAgm"
              class="mt-0 pt-0"
            >
              <v-radio
                label="Yes"
                :value="true"
              />
              <v-radio
                label="No - Specify AGM Year below"
                class="pt-2"
                :value="false"
              />
            </v-radio-group>
          </v-col>
        </v-row>

        <!-- AGM year -->
        <v-row no-gutters>
          <v-col
            cols="12"
            sm="3"
          >
            <strong>AGM Year</strong>
          </v-col>
          <v-col
            cols="12"
            sm="9"
          >
            <AgmYear
              v-model="data.agmYear"
              label="AGM year"
              :rules="agmYearRules"
              :disableEdit="isFirstAgm"
              @valid="agmYearValid=$event"
            />
          </v-col>
        </v-row>
      </div>

      <v-divider class="mx-4" />

      <div
        class="px-6 py-7"
        :class="{ 'invalid-section': !secondSectionValid && showErrors }"
      >
        <v-expand-transition>
          <!-- annual reference / AGM date -->
          <v-row
            v-if="!isFirstAgm"
            no-gutters
          >
            <v-col
              cols="12"
              sm="3"
              class="pr-4"
            >
              <strong>Most recent annual reference date or AGM date</strong>
            </v-col>
            <v-col
              cols="12"
              sm="9"
            >
              <DatePicker
                class="pt-2"
                title="Previous AGM date or a reference date"
                nudge-right="40"
                :minDate="incorporationDateText"
                :maxDate="data.currentDate"
                :inputRules="dateRules"
                @emitDate="data.prevAgmDate = $event"
                @emitCancel="data.prevAgmDate = ''"
              />
            </v-col>
          </v-row>
        </v-expand-transition>

        <!-- extension already requested? -->
        <v-row no-gutters>
          <v-col
            cols="12"
            sm="3"
            class="pr-4"
          >
            <strong>Has an extension been requested for this AGM year already?</strong>
          </v-col>
          <v-col
            cols="12"
            sm="9"
          >
            <v-radio-group
              id="prev-extension-radio-group"
              v-model="data.isPrevExtension"
              class="mt-0 pt-0"
            >
              <v-radio
                label="Yes - Specify the date the extension expires"
                :value="true"
              />
              <v-expand-transition>
                <DatePicker
                  v-if="data.isPrevExtension"
                  class="pt-2 pl-8"
                  title="Date of extension expiry"
                  nudge-right="40"
                  :disablePicker="!data.isPrevExtension"
                  :showCurrent="prevExpiryDateMin"
                  :minDate="prevExpiryDateMin"
                  :maxDate="prevExpiryDateMax"
                  :inputRules="dateRules"
                  @emitDate="data.prevExpiryDate = $event"
                  @emitCancel="data.prevExpiryDate = ''"
                />
              </v-expand-transition>
              <v-radio
                label="No - this is the first extension request for this AGM"
                class="pt-2"
                :value="false"
              />
            </v-radio-group>
          </v-col>
        </v-row>
      </div>
    </template>
  </VcardTemplate>
</template>

<script lang="ts">
import { Component, Emit, Prop, Vue, Watch } from 'vue-property-decorator'
import { VcardTemplate } from '@/components/common'
import { AgmExtEvalIF } from '@/interfaces'
import { DatePicker } from '@bcrs-shared-components/date-picker'
import AgmYear from '@/components/AgmLocationChange/AgmYear.vue'
import { DateUtilities } from '@/services'

@Component({
  components: {
    AgmYear,
    DatePicker,
    VcardTemplate
  }
})
export default class ExtensionRequest extends Vue {
  @Prop({ required: true }) readonly data!: AgmExtEvalIF
  @Prop({ default: false }) readonly showErrors!: boolean

  /** Variables for validation rules. */
  isValid = false
  agmYearValid = false

  get firstSectionValid (): boolean {
    return this.data.isFirstAgm != null && this.agmYearValid
  }

  get secondSectionValid (): boolean {
    const isPrevExtensionValid = (
      (this.data.isPrevExtension && !!this.data.prevExpiryDate) ||
      (this.data.isPrevExtension === false)
    )

    if (this.isFirstAgm) {
      return isPrevExtensionValid
    } else {
      return this.data.prevAgmDate && isPrevExtensionValid
    }
  }

  /** The array of validations rule(s) for the AGM Year text field. */
  get agmYearRules (): Array<(v) => boolean | string> {
    return [
      v => !!v || 'A year is required.',
      v => (!!v && v.length === 4) || 'Please enter a valid year.',
      v => parseInt(v) >= this.data.incorporationDate?.getFullYear() ||
        'Year cannot be before incorporation date.',
      v => !DateUtilities.isDateFuture(v) || 'Year cannot be in the future.'
    ]
  }

  /** The array of validations rule(s) for the  date fields. */
  get dateRules (): Array<(v) => boolean | string> {
    return [
      v => !!v || 'A date is required.'
    ]
  }

  /** Whether to disable the editing of AGM Year field. */
  get isFirstAgm (): boolean {
    // Field disabled on first load when value is null
    if (this.data.isFirstAgm == null) {
      return true
    }

    // Field disabled when it is first agm
    return this.data.isFirstAgm
  }

  /** Hide isFirstAgm question if IncorporationDate >= 30 months ago */
  get is30MonthsAfterIncorp (): boolean {
    if (
      DateUtilities.subtractDates(
        DateUtilities.dateToYyyyMmDd(this.data.incorporationDate),
        this.data.currentDate
      ) >= 30
    ) {
      this.data.isFirstAgm = false
      return true
    } else {
      return false
    }
  }

  /** Extension expiry maximum date allowed: 12 months after the original deadline. */
  get prevExpiryDateMax (): string {
    return this.addMonths(this.originalDeadline, 12)
  }

  /** Extension expiry minimum date allowed: the original deadline. */
  get prevExpiryDateMin (): string {
    return this.originalDeadline
  }

  /**
   * The AGM deadline before any extension (YYYY-MM-DD), per the api rules: 18 months after incorporation for
   * the first AGM; the earlier of the reference date + 15 months and December 31 of the AGM year otherwise.
   */
  get originalDeadline (): string {
    if (this.isFirstAgm) {
      return this.addMonths(DateUtilities.dateToYyyyMmDd(this.data.incorporationDate), 18)
    }
    const fromRefDate = this.addMonths(this.data.prevAgmDate, 15)
    const yearEnd = (this.data.agmYear?.length === 4) ? `${this.data.agmYear}-12-31` : null
    return (yearEnd && yearEnd < fromRefDate) ? yearEnd : fromRefDate
  }

  /** Incorporation date as text. */
  get incorporationDateText (): string {
    return DateUtilities.dateToYyyyMmDd(
      this.data?.incorporationDate
    )
  }

  /** Called when isFirstAgm radio group changes. */
  @Watch('data.isFirstAgm')
  onIsFirstAgmChanged (val: boolean): void {
    if (val) {
      this.data.agmYear = this.data.incorporationDate.getFullYear().toString()
      this.data.prevAgmDate = null
    } else {
      this.data.agmYear = ''
    }
  }

  /** Called when isPrevExtension radio group changes. */
  @Watch('data.isPrevExtension')
  onIsPrevExtensionChanged (val: boolean): void {
    if (!val) {
      this.data.prevExpiryDate = null
    }
  }

  /** Watches all data properties to keep track of changes. */
  @Watch('data.isFirstAgm')
  @Watch('data.agmYear')
  @Watch('data.prevAgmDate')
  @Watch('data.isPrevExtension')
  @Watch('data.prevExpiryDate')
  @Watch('data.currentDate')
  @Watch('agmYearValid')
  private onHaveChanges (): void {
    this.checkEligibility()
    this.checkValidity()
  }

  /** Adds months to a YYYY-MM-DD date, clamping to the end of the resulting month (eg: Dec 31 + 6 = Jun 30). */
  addMonths (date: string, months: number): string {
    if (date?.length !== 10) return null
    const [year, month, day] = date.split('-').map(Number)
    const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
    return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().substring(0, 10)
  }

  /** Whole months from one YYYY-MM-DD date to a later one (0 when "to" is not after "from"). */
  wholeMonthsBetween (from: string, to: string): number {
    if (!from || !to || to <= from) return 0
    const [fromYear, fromMonth] = from.split('-').map(Number)
    const [toYear, toMonth] = to.split('-').map(Number)
    let months = (toYear - fromYear) * 12 + (toMonth - fromMonth)
    if (this.addMonths(from, months) > to) months--
    return Math.max(months, 0)
  }

  /**
   * Evaluates the request against the api rules: expired once the current deadline has passed, nothing left
   * once 12 months of extensions have been used, otherwise up to 6 months counted from the original deadline.
   * The api writes the granted extension at submit; this keeps the form from offering what the api refuses.
   */
  evaluateEligibility (): void {
    const original = this.originalDeadline
    const latest = this.addMonths(original, 12)
    const current = this.data.isPrevExtension ? this.data.prevExpiryDate : original

    if (this.data.currentDate > current) {
      this.data.requestExpired = true
    }
    if (current >= latest) {
      this.data.alreadyExtended = true
    }
    if (this.data.requestExpired || this.data.alreadyExtended) return

    const monthsUsed = this.wholeMonthsBetween(original, current)
    const duration = Math.min(6, 12 - monthsUsed)
    this.data.isEligible = true
    this.data.extensionDuration = duration
    if (current === this.addMonths(original, monthsUsed)) {
      // whole months used: count from the original deadline so a month end does not lose a day each time
      this.data.agmDueDate = this.addMonths(original, monthsUsed + duration)
    } else {
      const extended = this.addMonths(current, duration)
      this.data.agmDueDate = (extended < latest) ? extended : latest
    }
  }

  /** Checks eligibility for agm request */
  checkEligibility (): void {
    this.data.isEligible = false
    this.data.extensionDuration = null
    this.data.agmDueDate = null
    this.data.alreadyExtended = false
    this.data.requestExpired = false

    const hasPrevExtension = this.data.isPrevExtension
      ? !!this.data.prevExpiryDate
      : (this.data.isPrevExtension === false)
    const hasDeadlineInputs = this.isFirstAgm ? !!this.data.incorporationDate : !!this.data.prevAgmDate
    if (hasPrevExtension && hasDeadlineInputs) {
      this.evaluateEligibility()
    }
    this.emitData()
  }

  /** Whether the extension request is valid or not */
  checkValidity (): void {
    this.isValid = (this.firstSectionValid && this.secondSectionValid)

    this.emitValid()
  }

  /** Emits an event of the updated data object. */
  @Emit('update:data')
  private emitData (): AgmExtEvalIF {
    return this.data
  }

  /** Emits an event indicating whether or not this component is valid. */
  @Emit('valid')
  private emitValid (): boolean {
    return this.isValid
  }
}
</script>

<style lang="scss" scoped>
@import '@/assets/styles/theme.scss';

.agm-year-textfield {
  max-width: 50%;
}
</style>
