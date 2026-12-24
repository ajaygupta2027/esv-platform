import { pdf } from "@react-pdf/renderer";
import { StudentCertificateV1 } from "./template";
import type { CertRenderData } from "./types";

export async function renderStudentCertPdf(
  data: CertRenderData
): Promise<Buffer> {
  const output: unknown = await pdf(<StudentCertificateV1 data={data} />).toBuffer();

  if (Buffer.isBuffer(output)) {
    return output;
  }

  if (output instanceof Uint8Array) {
    return Buffer.from(output);
  }

  const chunks: Buffer[] = [];

  if (
    output &&
    typeof output === "object" &&
    Symbol.asyncIterator in output
  ) {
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

  throw new Error("Unsupported PDF buffer output from @react-pdf/renderer.");
}
