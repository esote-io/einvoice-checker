# French e-invoicing rules (BR-FR, Flux 2), version 1.4.0.04

Source: `phive-rules-france` 5.1.4 on Maven Central (com.helger.phive.rules), files
`external/schematron/ctc/1.4.0.04/xslt/20260903_BR-FR-Flux2-Schematron-{CII,UBL}_V1.4.0.04.xslt`.
The rules were written by FNFE-MPE (https://github.com/fnfempe/France_RFE) and are published
under the Apache License 2.0; see LICENSE and NOTICE in this folder.

Maven Central ships them compiled to XSLT. `scripts/sch-from-xslt.ts` turns each XSLT back into
Schematron (`BR-FR-Flux2-CII.sch`, `BR-FR-Flux2-UBL.sch`) so our rule compiler can read them:

    npx tsx scripts/sch-from-xslt.ts artefacts/fr-ctc-1.4.0.04/xslt/20260903_BR-FR-Flux2-Schematron-CII_V1.4.0.04.xslt artefacts/fr-ctc-1.4.0.04/BR-FR-Flux2-CII.sch
    npx tsx scripts/sch-from-xslt.ts artefacts/fr-ctc-1.4.0.04/xslt/20260903_BR-FR-Flux2-Schematron-UBL_V1.4.0.04.xslt artefacts/fr-ctc-1.4.0.04/BR-FR-Flux2-UBL.sch

The tests check that both .sch files have as many asserts and reports as the XSLT has.
