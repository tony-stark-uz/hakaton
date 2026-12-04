// Rasmiy blankalar uslubi (A4, Times New Roman 14pt, bo'sh joylar ostida izohlar) — 2- va 3-bosqich hujjatlari uchun umumiy.
/** Blanka uslubi: ekranda ham, chop etishda ham bir xil (65-namuna proporsiyalari) */
/** Ko'rinadigan matn kursori: oq hoshiyali to'q ko'k "I" — oq varaqda ham, har qanday Windows ko'rsatkich sxemasida ham ko'rinadi */
const BLANK_CURSOR = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='24' viewBox='0 0 16 24'><path d='M4 2h3a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H4M12 2H9a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h3M5.5 12h5' fill='none' stroke='white' stroke-width='4' stroke-linecap='round' stroke-linejoin='round'/><path d='M4 2h3a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H4M12 2H9a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h3M5.5 12h5' fill='none' stroke='%231D4ED8' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/></svg>") 8 12, text`;

export const SHEET_CSS = `
.bn-page{width:210mm;min-height:297mm;padding:20mm 15mm 20mm 25mm;margin:0 auto;background:#fff;color:#000;font-family:"Times New Roman",Times,serif;font-size:14pt;line-height:1.5;text-align:justify;box-sizing:border-box;hyphens:auto}
.bn-p{margin:0;text-indent:1.25cm}
.bn-np{margin:0;text-align:left}
.bn-c{text-align:center;margin:0}
.bn-r{text-align:right;margin:0}
.bn-title{text-align:center;font-weight:bold;margin:0}
.bn-sp{letter-spacing:.4em}
.bn-gap{height:.75em}
.bn-row{display:flex;justify-content:space-between;align-items:flex-start;gap:1em}
.bn-f{display:inline-flex;flex-direction:column;vertical-align:top;text-indent:0;max-width:100%}
.bn-f input{font:inherit;color:inherit;border:0;border-bottom:1px solid #000;background:transparent;padding:0 2px;text-align:center;width:100%;outline:none;line-height:1.35;border-radius:0}
.bn-in{display:block;min-height:1.35em;border-bottom:1px solid #000;padding:0 2px;text-align:center;line-height:1.35;outline:none;white-space:pre-wrap;overflow-wrap:anywhere;text-indent:0;cursor:${BLANK_CURSOR};caret-color:#1D4ED8}
.bn-filled{display:inline;width:auto !important;max-width:none}
.bn-filled .bn-in{display:inline;border-bottom:0;padding:0;text-align:inherit;line-height:inherit}
.bn-block textarea:not(:placeholder-shown){background-image:none}
.bn-in:hover{background:#F3F7FF}
.bn-auto,.bn-auto .bn-in{cursor:pointer}
.bn-auto:hover .bn-in,.bn-auto:focus-visible .bn-in{background:#FFF4DB}
.bn-auto:focus-visible{outline:2px solid #F59E0B;outline-offset:1px}
.bn-in:focus{background:#EEF4FF}
.bn-block textarea{cursor:${BLANK_CURSOR};caret-color:#1D4ED8}
.bn-block textarea:hover{background-color:#F8FAFF}
.bn-f input:focus,.bn-block textarea:focus{background:#EEF4FF}
.bn-cap{font-size:9pt;line-height:1.15;text-align:center;font-style:normal}
.bn-block{text-indent:0}
.bn-block textarea{font:inherit;color:inherit;display:block;width:100%;border:0;border-radius:0;padding:0;margin:0;outline:none;resize:none;text-align:justify;line-height:1.5em;field-sizing:content;background:transparent;background-image:linear-gradient(to bottom,transparent calc(1.5em - 1px),#000 calc(1.5em - 1px));background-size:100% 1.5em;background-attachment:local}
.bn-err .bn-in,.bn-err input,.bn-err textarea{background-color:#FEE2E2 !important;border-bottom-color:#DC2626 !important}
.bn-err .bn-cap{color:#DC2626}
.bn-m.bn-full{display:inline;min-width:0;border-bottom:0;padding:0}
.bn-m{display:inline-block;min-width:9em;border-bottom:1px solid #000;text-align:center;text-indent:0;padding:0 .3em;line-height:1.35}
.bn-sign{display:grid;grid-template-columns:1fr 6.5em 1fr;column-gap:1em;row-gap:.35em;align-items:end;margin:0}
.bn-sign .bn-s{text-align:center}
.bn-b{font-weight:bold}
.bn-val{border-bottom:1px solid #000;padding:0 2px}
.bn-valf{padding:0 2px;white-space:pre-wrap}
.bn-text{white-space:pre-wrap}

.bn-table{width:100%;border-collapse:collapse;margin:.35em 0 .5em;font-size:12.5pt;line-height:1.3;text-align:left;text-indent:0}
.bn-table td{border:1px solid #000;padding:1px 5px;vertical-align:top}
.bn-table td.bn-tn{width:2.4em;text-align:right;font-weight:bold}
.bn-table td.bn-tl{width:44%;font-weight:bold}
.bn-table .bn-f{display:block;width:100% !important}
.bn-table .bn-in{border-bottom:0;text-align:left}
.bn-table .bn-filled .bn-in{display:block}
.bn-qa{margin:0;text-indent:1.25cm}
.bn-sg{display:grid;grid-template-columns:auto 1fr auto;column-gap:1em;align-items:end;margin:.15em 0 .45em;text-align:left}
.bn-sg .bn-ln{border-bottom:1px solid #000;height:1.1em;max-width:9em;width:100%;justify-self:center}
@media print{.bn-page{margin:0;page-break-after:always}}
`;
