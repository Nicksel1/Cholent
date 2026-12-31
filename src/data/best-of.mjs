// "Top 5 of the year" pages: cholentandchill.com/best-of-<year>/
// Nechemiah's own picks, in his order (not sorted by score), as posted on his status.
// spot: the location's id on the site (last part of /spots/<id>/), for the "See the spot" link. Leave it out if it isn't on the site.
// photo: in src/img/best/. Leave price out if unknown.
// video: YouTube id for the "Watch the review" button; taken from the spot when there is one.
export const BEST_OF = {
  2026: [
    { spot: "cholent-dvir-jerusalem", name: "Cholent Shel Dvir", photo: "2026-1.webp",
      line: "Hidden inside a warehouse and loaded with barley. About half a kilo of melt-in-your-mouth meat.",
      where: "Gesher HaChaim 6, Jerusalem", hechsher: "Rav Yaakov Cohen (private)" },
    { spot: "hanyacholent-beit-shemesh", name: "Haneytc'hont", photo: "2026-2.webp",
      line: "Voted the best cholent in Israel. Lots of beans and a crazy amount of meat.",
      where: "Rav Zvid 10, Beit Shemesh", hechsher: "Beitar Kashrut, Rav Weiss", comped: true },
    { spot: "hachamishi-bakfar", name: "HaChamishi BaKfar", photo: "2026-3.webp",
      line: "Heavy on the meat, heavy on the barley, almost no beans.",
      where: "Wadi 10, Ein Naqquba", hechsher: "Rubin, Machpud, Eda Chareidis", price: "₪42–55", comped: true },
    { name: "Aronale", photo: "2026-4.webp", video: "JEdqn9AfQow",
      line: "Down a narrow Bnei Brak alley: homemade kishka, and wheat cooked in a sack.",
      where: "Orlean 21, Bnei Brak", hechsher: "Badatz Eida Chareidis, Rav Machpud meat", price: "₪40 deal" },
    { name: "Cholent Oz veGaon", photo: "2026-5.webp",
      line: "The most mixed crowd I've ever seen at a cholent spot.",
      where: "Migdal Oz, Gush Etzion", hechsher: "Rabbanut Mehadrin Gush Etzion", price: "₪45–65" },
  ],
};
