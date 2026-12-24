import { pdf } from "@react-pdf/renderer";
import { AffiliationCertificateV1 } from "./affiliation-template";

export interface AffiliationRenderData {
  serial: string;
  franchiseCode: string;
  instituteName: string;
  ownerName: string;
  address: string;
  city: string;
  state: string;
  issuedAt: string;
  validUntil: string;
  verifyUrl: string;
  qrDataUrl: string;
  badges: { name: string; logoUrl: string | null }[];
  headOffice: string;
}

async function toNodeBuffer(output: unknown): Promise<Buffer> {
  if (Buffer.isBuffer(output)) return output;
  if (output instanceof Uint8Array) return Buffer.from(output);

  const chunks: Buffer[] = [];
  if (output && typeof output === "object" && Symbol.asyncIterator in output) {
    for await (const chunk of output as AsyncIterable<Uint8Array | string>) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
  if (
    output &&
    typeof output === "object" &&
    "getReader" in output &&
    typeof (output as { getReader?: unknown }).getReader === "function"
  ) {
    const reader = (
      output as {
        getReader: () => {
          read: () => Promise<{ done: boolean; value?: Uint8Array }>;
        };
      }
    ).getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  }
  throw new Error("Unsupported PDF output from @react-pdf/renderer.");
}

export async function renderAffiliationCertPdf(
  data: AffiliationRenderData
): Promise<Buffer> {
  const out = await pdf(<AffiliationCertificateV1 data={data} />).toBuffer();
  return toNodeBuffer(out);
}