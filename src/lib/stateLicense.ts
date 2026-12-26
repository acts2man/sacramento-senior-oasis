/** The state's public search for licensed care homes (CDSS Community Care Licensing). */
export const STATE_LICENSE_SEARCH_URL = 'https://www.ccld.dss.ca.gov/carefacilitysearch/';

/**
 * The state's own page for one licence: status, visits, citations and complaints.
 * Our roster export drops the leading zero on some licence numbers (El Dorado
 * County's start with 09), so pad back to the state's nine digits.
 */
export const stateLicenseRecordUrl = (licenseNumber?: string): string =>
  licenseNumber && /^\d{8,9}$/.test(licenseNumber)
    ? `${STATE_LICENSE_SEARCH_URL}FacDetail/${licenseNumber.padStart(9, '0')}`
    : STATE_LICENSE_SEARCH_URL;
