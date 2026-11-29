// Detail pages of the arrangements: tour.njk is rendered once per tour (tours.json) and per language.
// Overrides the one-page-per-language pagination of pages.11tydata.json.
//   tour     the arrangement from tours.json
//   lang     the page language
//   pageKey  the tour id; the page's own data is src/_data/tourPages/<tour id>.json
//   navKey   menu item to highlight: the category's own page (rafting) or the all-tours page
import { pageFile } from "../../lib/urls.js";

export default {
  pagination: {
    data: "tours",
    size: 1,
    alias: "entry",
    before(tours, data) {
      return tours.flatMap((tour) => Object.keys(data.languages).map((lang) => ({ tour, lang })));
    },
  },
  eleventyComputed: {
    tour: (data) => data.entry.tour,
    lang: (data) => data.entry.lang,
    pageKey: (data) => data.entry.tour.id,
    navKey: (data) =>
      data.tourCategories.find((category) => category.id === data.entry.tour.category)?.page ?? data.site.offersPage,
  },
  permalink: (data) => pageFile(data, data.entry.tour.id, data.entry.lang),
};
