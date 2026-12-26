# Third-party material

Our own code is MIT (see LICENSE). These parts keep their own licences:

| Path | What | Licence |
|---|---|---|
| packages/einvoice-core/artefacts/cen-en16931-1.3.17 | CEN/TC 434 EN 16931 validation artefacts 1.3.17 | EUPL-1.2 (LICENSE.txt) |
| packages/einvoice-core/artefacts/xrechnung-schematron-2.6.0 | KoSIT XRechnung Schematron 2.6.0 | Apache-2.0 (LICENSE) |
| packages/einvoice-core/artefacts/fr-ctc-1.4.0.04 | French e-invoicing rules BR-FR Flux 2 1.4.0.04 by FNFE-MPE, from phive-rules-france 5.1.4 (XSLT turned back into Schematron by scripts/sch-from-xslt.ts) | Apache-2.0 (LICENSE, NOTICE) |
| packages/einvoice-core/artefacts/facturx-1.10.0 | Factur-X 1.10.0 / ZUGFeRD 2.6 XSD and Schematron | Apache-2.0 (NOTICE.md) |
| packages/einvoice-core/artefacts/ubl-2.1 | OASIS UBL 2.1 XSD | OASIS IPR Policy (NOTICE.md) |
| packages/einvoice-core/artefacts/cii-d16b | UN/CEFACT CII D16B XSD | UN/CEFACT (NOTICE.md) |
| packages/einvoice-core/vendor/fontoxpath | fontoxpath, patched for exact xs:decimal arithmetic (esote-decimal.patch) | MIT (LICENSE.md) |
| packages/einvoice-core/test/fixtures/cen | CEN business example invoice | EUPL-1.2 (NOTICE.txt) |

The compiled rule files built from these sources (rules/*.json) carry the licence of their source.
This tool applies EN 16931-1:2017+A1:2019 through the CEN validation artefacts 1.3.17. EN 16931 is published by CEN; national versions (DIN EN 16931, NF EN 16931) by the national standards bodies.

ZUGFeRD, Factur-X, XRechnung and Peppol are names or marks of their owners (FeRD, FNFE-MPE, KoSIT, OpenPeppol). ESOTE is not affiliated with or certified by them.
