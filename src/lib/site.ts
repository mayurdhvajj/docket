// Business details shown on the website, legal pages and footer.
// Fill these in to match your Udyam / GST registration exactly: Meta and Razorpay check that they match.

export const SITE = {
  name: "Docket",
  /** Registered business name, exactly as on your Udyam / GST certificate. */
  legalName: "Docket",
  /** Who runs it, e.g. "a sole proprietorship registered in Gujarat, India". */
  entity: "a sole proprietorship based in India",
  domain: "docket.in",
  email: "hello@docket.in",
  /** WhatsApp / phone with country code, digits only, e.g. "919876543210". Leave empty to hide. */
  phone: "",
  /** Full postal address as on your registration. Meta's business verification looks for it. */
  address: "",
  city: "India",
  /** Grievance officer under India's DPDP Act. Defaults to the owner via the email above. */
  grievanceName: "",
  lastUpdated: "14 December 2026",
};

export const waLink = (text = "") => (SITE.phone ? `https://wa.me/${SITE.phone}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "");
