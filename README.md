# ESOTE e-invoice checker

Checks EU e-invoices (XRechnung, ZUGFeRD / Factur-X, EN 16931 CII and UBL) against the official
rules, entirely in the browser. The file never leaves the user's computer.

- `packages/einvoice-core`: validation engine. Compiles the official Schematron to JSON, evaluates it
  with a patched fontoxpath (exact decimal arithmetic), validates XSD with libxml2-wasm, reads
  hybrid PDFs with pdf-lib, and explains each finding in plain English, German and French.
- `apps/checker`: the web page (Vite, no framework, Web Worker).

```sh
npm install
npm run build:rules -w @esote/einvoice-core
npm test -w @esote/einvoice-core
npm run build -w @esote/checker
```

Results match Saxon-HE running the official XSLT on all official samples and ~2,500 mutated invoices.

Made by [ESOTE](https://esote.io). Licence: MIT, except third-party material listed in THIRD-PARTY-NOTICES.md.
