# CR-14 · Release review

## Frozen inputs

The current comparison uses a single Chennai airport report type. The predeclared target in 7ac93de is the original report code. d7c7efe locked a one-feature comparator and three-feature candidate using 67 of 86 training reports. The NOAA NCEI CSV address returned an HTML page. The NOAA Global Hourly public mirror had the original SYNOP remarks, so we used that file and reserved the NCEI compressed fixed-width stream for a second calculation. Both are renditions of the same station reports. Report amounts, timing and all historical forecasts are retrospective. The timestamp is explicit but does not establish actual original receipt time. Code 3 in AA1 is a concern about accumulation, whereas iR = 3 in a raw SYNOP report is a zero-precipitation indicator. These are distinct fields.

## Real availability check

3de6f6c added a public single-use airport receipt completely separate from the owner forecast service. At 18:28 IST on 29 December the 12 UTC forecast needed for the 31 December morning report was unavailable. A direct status check returned HTTP 400 for the 29 December run and the older 28 December run was available. No receipt was written. Synthetic checks of later settlement are software tests exclusively. Do not backdate unavailable forecasts. Do not score or edit the separate V5.5 private receipt.
