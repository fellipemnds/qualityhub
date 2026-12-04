// Os guias em PDF (T25): node docs/guias/gerar/pdf.mjs <pasta dos guias> <pasta de saída> <guia>...
// shortcut: o caminho do Playwright e o pandoc são os da sessão na nuvem; no PC, instalar os dois antes

import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "/opt/node22/lib/node_modules/playwright/index.mjs";

const [dir, saida, ...guias] = process.argv.slice(2);
const css = readFileSync(new URL("guia.css", import.meta.url), "utf8");
const b = await chromium.launch();
const p = await b.newPage();
for (const g of guias) {
    const corpo = execFileSync("pandoc", [`${dir}/${g}.md`, "-f", "markdown-implicit_figures", "-t", "html"], {
        encoding: "utf8",
    });
    const tmp = `${dir}/_${g}.html`;
    writeFileSync(
        tmp,
        `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${css}</style></head><body>${corpo}</body></html>`,
    );
    await p.goto(`file://${tmp}`);
    await p.pdf({
        path: `${saida}/${g}.pdf`,
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate:
            '<div style="width:100%;margin:0 18mm;padding-top:2mm;border-top:0.3mm solid #e4e4e7;font:8pt sans-serif;color:#71717a">QualityHub · guia de uso · versão de 04/12/2026 · página <span class="pageNumber"></span> de <span class="totalPages"></span></div>',
    });
    rmSync(tmp);
    console.log("pdf:", `${saida}/${g}.pdf`);
}
await b.close();
