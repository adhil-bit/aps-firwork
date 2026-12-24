# Fonts

Every file in this folder is a Latin subset (basic Latin, Latin-1, common punctuation and the rupee sign)
of an open-source typeface, converted to WOFF. All of them are licensed under the
SIL Open Font License, Version 1.1, which permits bundling and redistribution.
The full licence text for each family, with its copyright line, is in `licenses/`.

| Files | Typeface | Copyright | Licence |
|---|---|---|---|
| anton.woff | Anton | 2020 The Anton Project Authors | [OFL 1.1](licenses/OFL-anton.txt) |
| archivo-black.woff | Archivo Black | 2017 The Archivo Black Project Authors | [OFL 1.1](licenses/OFL-archivoblack.txt) |
| bitter.woff | Bitter (variable, weights 400 to 900) | 2011 The Bitter Project Authors | [OFL 1.1](licenses/OFL-bitter.txt) |
| bitter-extrabold.woff | Bitter, fixed at weight 800, Latin subset (landing page headings) | 2011 The Bitter Project Authors | [OFL 1.1](licenses/OFL-bitter.txt) |
| cardo.woff, cardo-italic.woff | Cardo | 2002-2011 David J. Perry | [OFL 1.1](licenses/OFL-cardo.txt) |
| crimson.woff, crimson-semibold.woff | Crimson Text | 2010 The Crimson Text Project Authors | [OFL 1.1](licenses/OFL-crimsontext.txt) |
| dmsans.woff | DM Sans (variable, weights 300 to 700) | 2014 The DM Sans Project Authors | [OFL 1.1](licenses/OFL-dmsans.txt) |
| fira.woff, fira-bold.woff, fira-black-italic.woff | Fira Sans | 2012-2016 The Mozilla Foundation and Telefonica S.A. | [OFL 1.1](licenses/OFL-firasans.txt) |
| gelasio.woff, gelasio-italic.woff | Gelasio (variable, weights 400 to 700) | 2022 The Gelasio Project Authors | [OFL 1.1](licenses/OFL-gelasio.txt) |
| inter.woff, inter-semibold.woff | Inter | 2016 The Inter Project Authors | [OFL 1.1](licenses/OFL-inter.txt) |
| lora.woff, lora-italic.woff | Subset of Lora (variable, weights 400 to 700), renamed "Courtyard Serif" | 2011 The Lora Project Authors | [OFL 1.1](licenses/OFL-lora.txt) |
| montserrat.woff | Montserrat (variable, weights 200 to 600) | 2011 The Montserrat Project Authors | [OFL 1.1](licenses/OFL-montserrat.txt) |
| poppins.woff, poppins-medium.woff, poppins-bold.woff | Poppins | 2020 The Poppins Project Authors | [OFL 1.1](licenses/OFL-poppins.txt) |

Lora declares "Lora" as a Reserved Font Name, and a subset counts as a modified version, so the
subset files carry the name "Courtyard Serif" internally and in the stylesheet. The other families
declare no reserved name that applies (Bitter reserves "Bitter Pro" only).

To add characters that are missing (for example Tamil, Malayalam or Hindi text), replace the
relevant file with a fuller version of the same typeface or add a new `@font-face` rule at the
top of `css/style.css`.
