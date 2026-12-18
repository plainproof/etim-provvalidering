/* Plainproof – provvalidering av artikeldata.
 *
 * DEMOMODELL. Påhittad och avsiktligt liten. Den är uppbyggd som ETIM-modellen
 * (klass → egenskaper → värdelistor och enheter) men innehåller INGEN data ur
 * ETIM-klassifikationen. Koderna börjar på X (XC, XF, XV) för att inte kunna
 * förväxlas med officiella ETIM-koder (EC, EF, EV, EU).
 */
(function (root) {
  "use strict";

  var MODEL = {
    name: "Demomodell 11 (påhittad)",
    classes: {
      XC0001: {
        name: "Downlight",
        mandatory: ["XF001", "XF002", "XF003"],
        features: {
          XF001: { name: "Nominal voltage", type: "N", unit: "V" },
          XF002: { name: "Lamp power", type: "N", unit: "W" },
          XF003: { name: "Degree of protection (IP)", type: "A",
                   values: { XV101: "IP20", XV102: "IP44", XV103: "IP65" } },
          XF004: { name: "Dimmable", type: "L" },
          XF005: { name: "Housing colour", type: "A",
                   values: { XV201: "White", XV202: "Black", XV203: "Grey" } },
          XF006: { name: "Cut-out diameter", type: "N", unit: "mm" }
        }
      },
      XC0002: {
        name: "Miniature circuit breaker",
        mandatory: ["XF010", "XF011", "XF012"],
        features: {
          XF010: { name: "Rated current", type: "N", unit: "A" },
          XF011: { name: "Number of poles", type: "N", unit: "" },
          XF012: { name: "Tripping characteristic", type: "A",
                   values: { XV301: "B", XV302: "C", XV303: "D" } },
          XF013: { name: "Rated breaking capacity", type: "N", unit: "kA" }
        }
      },
      XC0003: {
        name: "Ball valve",
        mandatory: ["XF020", "XF022"],
        features: {
          XF020: { name: "Nominal diameter (DN)", type: "N", unit: "" },
          XF021: { name: "Connection", type: "A",
                   values: { XV401: "Internal thread", XV402: "External thread", XV403: "Press" } },
          XF022: { name: "Max. operating pressure", type: "N", unit: "bar" },
          XF023: { name: "Material of body", type: "A",
                   values: { XV501: "Brass", XV502: "Stainless steel" } },
          XF024: { name: "Suitable for drinking water", type: "L" }
        }
      },
      XC0004: {
        name: "Cable tray",
        retiredIn: "demomodell 11",
        replacedBy: "XC0005"
      },
      XC0005: {
        name: "Cable tray, perforated",
        mandatory: ["XF030", "XF031"],
        features: {
          XF030: { name: "Width", type: "N", unit: "mm" },
          XF031: { name: "Height", type: "N", unit: "mm" },
          XF032: { name: "Length", type: "N", unit: "mm" },
          XF033: { name: "Surface protection", type: "A",
                   values: { XV601: "Hot-dip galvanised", XV602: "Sendzimir galvanised", XV603: "Stainless steel" } }
        }
      }
    }
  };

  /* Tio exempelartiklar. Tre är rätt, sju har inlagda fel (se FACIT). */
  var EXAMPLE = [
    "artikelnr;klass;egenskap;värde;enhet",
    "A-1001;XC0001;XF001;230;V",
    "A-1001;XC0001;XF002;7;W",
    "A-1001;XC0001;XF003;XV102;",
    "A-1001;XC0001;XF004;true;",
    "A-1001;XC0001;XF005;XV201;",
    "A-1001;XC0001;XF006;68;mm",
    "A-1002;XC0001;XF001;230;V",
    "A-1002;XC0001;XF002;9;W",
    "A-1002;XC0001;XF003;IP44;",
    "A-1002;XC0001;XF004;false;",
    "A-1003;XC0001;XF001;230;V",
    "A-1003;XC0001;XF002;7;VA",
    "A-1003;XC0001;XF003;XV101;",
    "A-1004;XC0002;XF010;16;A",
    "A-1004;XC0002;XF011;1;",
    "A-1004;XC0002;XF012;XV301;",
    "A-1004;XC0002;XF013;6;kA",
    "A-1005;XC0002;XF010;10;A",
    "A-1005;XC0002;XF011;3;",
    "A-1005;XC0002;XF013;10;kA",
    "A-1006;XC0002;XF010;16A;A",
    "A-1006;XC0002;XF011;1;",
    "A-1006;XC0002;XF012;XV302;",
    "A-1007;XC0003;XF020;15;",
    "A-1007;XC0003;XF021;XV401;",
    "A-1007;XC0003;XF022;16;bar",
    "A-1007;XC0003;XF023;XV501;",
    "A-1007;XC0003;XF024;true;",
    "A-1008;XC0003;XF020;20;",
    "A-1008;XC0003;XF022;25;bar",
    "A-1008;XC0003;XF023;XV502;",
    "A-1008;XC0003;XF030;55;mm",
    "A-1009;XC0004;XF030;100;mm",
    "A-1009;XC0004;XF031;60;mm",
    "A-1010;XC0005;XF030;200;mm",
    "A-1010;XC0005;XF030;200;mm",
    "A-1010;XC0005;XF031;60,5;mm",
    "A-1010;XC0005;XF033;XV601;"
  ].join("\n");

  /* Facit: vilka felkoder varje exempelartikel ska ge. Tom lista = felfri. */
  var FACIT = [
    { id: "A-1001", expected: [], why: "Felfri." },
    { id: "A-1002", expected: ["E6"], why: "Kapslingsklass skriven som fritext (IP44) i stället för värdekoden XV102." },
    { id: "A-1003", expected: ["E5"], why: "Effekt angiven i VA; egenskapen har enheten W." },
    { id: "A-1004", expected: [], why: "Felfri." },
    { id: "A-1005", expected: ["E8"], why: "Utlösningskarakteristik (XF012) saknas men krävs i demoprofilen." },
    { id: "A-1006", expected: ["E4"], why: "Enheten ligger i värdefältet (16A); värdet ska vara ett tal." },
    { id: "A-1007", expected: [], why: "Felfri." },
    { id: "A-1008", expected: ["E3"], why: "Bredd (XF030) hör till kabelrännor, inte till kulventiler." },
    { id: "A-1009", expected: ["E2"], why: "Klassen XC0004 är utgången i demomodell 11 och ersatt av XC0005." },
    { id: "A-1010", expected: ["E4", "E9"], why: "Decimalkomma (60,5) och samma egenskap angiven två gånger." }
  ];

  var api = { MODEL: MODEL, EXAMPLE: EXAMPLE, FACIT: FACIT };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  else { root.PlainproofModel = api; }
})(typeof window !== "undefined" ? window : this);
