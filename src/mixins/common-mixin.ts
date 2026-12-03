import { Component, Vue } from 'vue-property-decorator'
import { isEqual, omit } from 'lodash'
import { Getter } from 'pinia-class'
import { useBusinessStore, useConfigurationStore } from '@/stores'
import { Navigate } from '@/utils'
import { FilingStatus } from '@/enums'

/**
 * Mixin that provides some useful common utilities.
 */
@Component({})
export default class CommonMixin extends Vue {
  @Getter(useConfigurationStore) getBusinessDashUrl!: string
  @Getter(useBusinessStore) getIdentifier!: string

  /** True if Vitest is running the code. */
  get isVitestRunning (): boolean {
    return (import.meta.env.VITEST !== undefined)
  }

  /**
   * Removes the specified properties from nested objects.
   * @param baseObj the base object
   * @param keys the nested object keys which to omit properties from
   * @param prop the properties to be removed
   */
  omitProps (baseObj: any, keys: Array<string>, prop: Array<string>): any {
    const parsedObj: any = {}
    Object.keys(baseObj).forEach(key => {
      parsedObj[key] = omit(baseObj[key], prop)
    })
    return parsedObj
  }

  /**
   * Compares two objects while omitting specified properties from the comparison.
   * @param objA the first object to compare
   * @param objB the second object to compare
   * @param props an optional array of properties to omit during the comparison
   * @returns a boolean indicating a match of objects
   */
  isSame (objA: object, objB: object, props: string[] = []): boolean {
    return isEqual({ ...omit(objA, props) }, { ...omit(objB, props) })
  }

  /**
   * Scrolls the window to the top of the specified element.
   * @param element the element to scroll to the top of
   */
  async scrollToTop (element: any): Promise<void> {
    // don't call window.scrollTo during Vitest tests because jsdom doesn't implement it
    if (element && !this.isVitestRunning) {
      await element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  /**
   * Identifies the first invalid flag and scrolls to the component.
   * @param validFlags list of current component validity flags
   * @param components list of current component IDs
   * @return whether all components are valid
   */
  async validateAndScroll (validFlags: object, components: object): Promise<boolean> {
    // Create an array of the _ordered_ validity flags
    const validFlagArray = Object.keys(validFlags).map(key => validFlags[key])

    // Find the _first_ corresponding component that is invalid
    const component = document.getElementById(components[validFlagArray.findIndex(f => !f)])

    // If there is an invalid component, scroll to it
    if (component) {
      await this.scrollToTop(component)
      return false
    }
    return true
  }

  /**
   * Navigates to the dashboard page, optionally with a filing ID.
   * @param identifier the identifier to include in the dashboard URL (optional)
   * @param filingId the filing ID to include in the dashboard URL (optional)
   */
  protected navigateToBusinessDashboard (identifier = this.getIdentifier, filingId = NaN): void {
    // redirect to the new Business Dashboard
    let dashboardUrl = `${this.getBusinessDashUrl}/${identifier}`
    if (!isNaN(filingId)) {
      dashboardUrl += `?filing_id=${filingId.toString()}`
    }
    Navigate(dashboardUrl)
  }

  /**
   * Navigates to the Pay page for a filing that was just submitted.
   * First puts the filing ID in this page's URL, so that if the user comes back from Pay
   * this page loads the submitted filing (and redirects to the dashboard) instead of
   * starting a new filing, which would fail with "another draft filing already exists".
   * @param payUrl the Pay URL to navigate to
   * @param filingId the ID of the submitted filing
   */
  protected async navigateToPayment (payUrl: string, filingId: number): Promise<void> {
    if (this.$route?.query?.filingId !== String(filingId)) {
      await this.$router?.replace({ query: { ...this.$route.query, filingId: String(filingId) } })
        .catch(() => {}) // ignore navigation errors, the redirect to Pay still happens
    }

    // if the browser restores this page from its back-forward cache (without reloading it),
    // the filing was already submitted, so go to the dashboard where payment can be resumed
    window.addEventListener('pageshow', (event: PageTransitionEvent) => {
      if (event.persisted) this.navigateToBusinessDashboard(this.getIdentifier)
    }, { once: true })

    Navigate(payUrl)
  }

  /**
   * Navigates to the dashboard if the specified filing is no longer a draft
   * (eg, it was submitted and the user came back from Pay). The dashboard is
   * where a pending filing's payment can be resumed.
   * @param filing the filing that was fetched to be resumed
   * @returns True if navigating to the dashboard (caller should stop loading the filing), else False
   */
  protected navigateToDashboardIfNotDraft (filing: any): boolean {
    const status = filing?.header?.status
    if (status && status !== FilingStatus.DRAFT) {
      this.navigateToBusinessDashboard(this.getIdentifier)
      return true
    }
    return false
  }

  /**
   * Check if an obj is empty.
   * @param obj the obj to check
   * @returns a boolean if the obj is empty
   */
  isEmptyObject (obj): boolean {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return true
    return Object.values(obj).every((v) => {
      return (
        v === null ||
        v === undefined ||
        (typeof v === 'string' && v.trim() === '') ||
        (Array.isArray(v) && v.length === 0)
      )
    })
  }
}
