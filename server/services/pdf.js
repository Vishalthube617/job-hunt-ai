import { PDFParse } from 'pdf-parse';

function cleanExtractedText(raw) {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractTextFromPdf(buffer) {
  if (!buffer || buffer.length === 0) {
    const err = new Error('Uploaded PDF file is empty.');
    err.statusCode = 400;
    throw err;
  }

  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const cleaned = cleanExtractedText(result?.text || '');

    if (!cleaned || cleaned.length < 20) {
      const err = new Error(
        'No selectable text was found in this PDF. Please upload a text-based PDF (scanned image PDFs are not supported).'
      );
      err.statusCode = 400;
      throw err;
    }

    return cleaned;
  } catch (err) {
    if (err?.statusCode) {
      throw err;
    }
    const parseError = new Error('Could not read the uploaded PDF file. Please verify it is a valid PDF.');
    parseError.statusCode = 400;
    throw parseError;
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {});
    }
  }
}
