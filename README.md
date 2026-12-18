# Provvalidering av artikeldata mot ETIM-struktur

Ett gratis prov för leverantörer inom el, VVS och bygg som ska leverera artikeldata i ETIM-struktur till grossist och inte har ett PIM-system. Tio artiklar kontrolleras med elva fasta regler: klass, egenskaper, värdelistor, enheter, dubbletter och uppgifter som saknas.

Provet körs i webbläsaren på sidan som hör till det här förrådet (GitHub Pages). Inget som skrivs in skickas någonstans.

## Viktigt

- Demon kör mot en **påhittad exempelmodell**, inte mot den officiella ETIM-modellen. Koderna börjar på X (`XC`, `XF`, `XV`) för att inte förväxlas med officiella ETIM-koder.
- Förrådet innehåller ingen data ur ETIM-klassifikationen och ingen svensk ETIM-översättning.
- Fristående tjänst utan koppling till ETIM International, ETIM Sverige, Finfo eller VVS Information.
- Sammanställt med AI-stöd.

## Innehåll

| Fil | Vad |
| --- | --- |
| `index.html` | Provvalideringen med tio exempelartiklar |
| `exempel/facit.html` | Facit: tre rätta artiklar, sju med sammanlagt åtta inlagda fel |
| `om.html` | Metod, demomodellen, licens för ETIM-klassifikationen |
| `pris.html`, `kassa.html` | Pris för en katalogkörning. Betalning finns inte ännu, och kassasidan säger det |
| `assets/model.js` | Demomodellen, exempeldata och facit |
| `assets/validator.js` | Reglerna E1–E11 |

## Katalogkörningen finns inte ännu

Prissidan beskriver en tjänst som inte är byggd: 2 900 kr för upp till 250 artiklar och 7 900 kr för upp till 1 500, exklusive moms. Den byggs om tillräckligt många visar att de vill köpa.

## ETIM-klassifikationen

ETIM-klassifikationen ges ut av ETIM International (etim-international.com) under Open Data Commons Attribution License (ODC-BY). Det här förrådet återger ingen del av den.

## Fel eller synpunkter

Öppna ett ärende (Issue). Ärenden är offentliga. Vi läser allt men lovar varken svar eller svarstid.

Licens: se `LICENSE.md`.
