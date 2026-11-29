// schema.org structured data (JSON-LD), added to the home page in every language.
// Built from site.json (business facts), tours.json (offers, each linking to its detail page) and rooms.json (price range),
// so prices and tours are never maintained twice.
import { translate } from "./i18n.js";
import { absoluteUrl, pagePath } from "./urls.js";

export function businessJsonLd(data, lang) {
  const { site, pages, images, tours, rooms } = data;
  const home = pages.home;
  const pageUrl = (key) => absoluteUrl(site, pagePath(data, key, lang));
  const prices = [...rooms.map((room) => room.priceEUR), ...tours.map((tour) => tour.price)];

  const json = {
    "@context": "https://schema.org",
    "@type": ["LodgingBusiness", "SportsActivityLocation"],
    "@id": site.url + "/#business",
    name: site.name,
    alternateName: site.alternateName,
    description: translate(home.seo.description, lang),
    url: pageUrl("home"),
    image: absoluteUrl(site, images[home.seo.image ?? home.hero.image].src),
    logo: absoluteUrl(site, site.logo),
    telephone: site.phone.display,
    email: site.email,
    address: { "@type": "PostalAddress", ...site.address },
    geo: { "@type": "GeoCoordinates", ...site.geo },
    hasMap: site.maps.link,
    sameAs: site.social.filter((link) => link.profile).map((link) => link.url),
    priceRange: `€${Math.min(...prices)}–€${Math.max(...prices)}`,
    makesOffer: tours.map((tour) => ({
      "@type": "Offer",
      name: translate(tour.name, lang),
      price: String(tour.price),
      priceCurrency: "EUR",
      url: pageUrl(tour.id),
    })),
  };
  // Escape "<" so the JSON can never close the surrounding <script> element.
  return JSON.stringify(json).replace(/</g, "\\u003c");
}
