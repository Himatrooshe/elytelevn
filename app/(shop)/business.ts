// Your shop's own details. Fill these in; empty ones are hidden from the website.
export const business = {
  phone: "", // e.g. "01XXXXXXXXX"
  email: "", // e.g. "hello@yourshop.com"
  instagram: "", // full link, e.g. "https://www.instagram.com/yourshop/"
  returns: "", // your return and exchange rules in your own words
};

export const hasContact = Boolean(business.phone || business.email || business.instagram);
