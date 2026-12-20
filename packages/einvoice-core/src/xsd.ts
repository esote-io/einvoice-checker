/**
 * XML Schema (XSD 1.0) validation with libxml2 compiled to WebAssembly.
 * Schema files are served from an in-memory bundle, so nothing is fetched
 * from the network while validating.
 */
import {
  XmlDocument,
  XmlBufferInputProvider,
  XsdValidator,
  XmlValidateError,
  XmlParseError,
  xmlRegisterInputProvider,
} from 'libxml2-wasm';

export interface SchemaBundle {
  /** Path of the main schema inside `files`, e.g. "ubl-2.1/maindoc/UBL-Invoice-2.1.xsd" */
  entry: string;
  /** All schema files by path */
  files: Record<string, string>;
}

export interface SchemaIssue {
  line: number;
  message: string;
}

const PREFIX = 'esote-schema:///';
const enc = new TextEncoder();
let provider: XmlBufferInputProvider | null = null;
const registeredFiles = new Set<string>();
const validators = new Map<string, XsdValidator>();

function ensureFiles(bundle: SchemaBundle): void {
  if (!provider) {
    provider = new XmlBufferInputProvider({});
    xmlRegisterInputProvider(provider);
  }
  for (const [path, text] of Object.entries(bundle.files)) {
    const url = PREFIX + path;
    if (!registeredFiles.has(url)) {
      provider.addBuffer(url, enc.encode(text));
      registeredFiles.add(url);
    }
  }
}

function validatorFor(bundle: SchemaBundle): XsdValidator {
  const key = bundle.entry;
  let v = validators.get(key);
  if (!v) {
    ensureFiles(bundle);
    const xsdDoc = XmlDocument.fromString(bundle.files[bundle.entry]!, { url: PREFIX + bundle.entry });
    try {
      v = XsdValidator.fromDoc(xsdDoc);
    } finally {
      xsdDoc.dispose();
    }
    validators.set(key, v);
  }
  return v;
}

/** Returns the schema problems found, or an empty list if the document is schema-valid. */
export function validateAgainstSchema(xml: string, bundle: SchemaBundle): SchemaIssue[] {
  const validator = validatorFor(bundle);
  let doc: XmlDocument;
  try {
    doc = XmlDocument.fromString(xml, { url: 'invoice.xml' });
  } catch (e) {
    if (e instanceof XmlParseError) return e.details.map((d) => ({ line: d.line, message: d.message.trim() }));
    throw e;
  }
  try {
    validator.validate(doc);
    return [];
  } catch (e) {
    if (e instanceof XmlValidateError) return e.details.map((d) => ({ line: d.line, message: d.message.trim() }));
    // Any other libxml2 failure: report it as a schema problem instead of crashing the check.
    return [{ line: 0, message: `The schema check could not complete: ${(e as Error)?.message ?? String(e)}` }];
  } finally {
    doc.dispose();
  }
}
