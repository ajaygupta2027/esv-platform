import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { CertRenderData } from "./types";

const s = StyleSheet.create({
  page: { flexDirection: "row", backgroundColor: "#F7F5F0" },
  frame: { margin: 16, border: "3 solid #C9A227", flexGrow: 1, padding: 8 },
  inner: {
    border: "1 solid #0A2540",
    flexGrow: 1,
    padding: 22,
    position: "relative",
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  corner: { fontSize: 8, color: "#0A2540" },
  wordmark: {
    fontSize: 20,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    marginTop: 6,
  },
  tagline: { fontSize: 8, letterSpacing: 2, color: "#B08A1E", marginTop: 2 },
  title: {
    fontSize: 30,
    fontFamily: "Times-Bold",
    letterSpacing: 6,
    color: "#0A2540",
    textAlign: "center",
    marginTop: 16,
  },
  sub: {
    fontSize: 10,
    fontStyle: "italic",
    color: "#333333",
    textAlign: "center",
    marginTop: 6,
  },
  name: {
    fontSize: 26,
    fontFamily: "Times-Italic",
    color: "#0A2540",
    textAlign: "center",
    marginTop: 8,
  },
  line: { fontSize: 10, color: "#333333", textAlign: "center", marginTop: 5 },
  course: {
    fontSize: 15,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    textAlign: "center",
    marginTop: 5,
  },
  watermark: {
    position: "absolute",
    top: 150,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 130,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    opacity: 0.06,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 22,
  },
  sigLine: {
    borderTop: "1 solid #0A2540",
    width: 130,
    paddingTop: 3,
    textAlign: "center",
  },
  sigName: { fontSize: 9, fontFamily: "Times-Bold", color: "#0A2540" },
  sigTitle: { fontSize: 7.5, color: "#555555" },
  badges: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  badgeImg: { width: 32, height: 32 },
  badgeText: {
    fontSize: 6.5,
    color: "#0A2540",
    borderWidth: 0.5,
    borderColor: "#C9A227",
    borderRadius: 3,
    padding: 3,
    maxWidth: 70,
    textAlign: "center",
  },
  qr: { width: 60, height: 60 },
  address: { fontSize: 7, color: "#555555", textAlign: "center", marginTop: 6 },
});

export function StudentCertificateV1({ data }: { data: CertRenderData }) {
  const issued = new Date(data.issuedAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <Document title={`Certificate ${data.serial}`}>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.frame}>
          <View style={s.inner}>
            <View style={s.row}>
              <Text style={s.corner}>Certificate No. {data.serial}</Text>
              <Text style={s.corner}>Enrollment No. {data.enrollmentNo}</Text>
            </View>
            <Text style={s.wordmark}>EduSkillVision</Text>
            <Text style={s.tagline}>CENTER FOR PROFESSIONAL EXCELLENCE</Text>
            <Text style={s.title}>CERTIFICATE</Text>
            <Text style={s.sub}>This credential is awarded to</Text>
            <Text style={s.name}>{data.studentName}</Text>
            {data.fatherName ? (
              <Text style={s.line}>Son / Daughter of {data.fatherName}</Text>
            ) : null}
            <Text style={s.line}>for successfully completing the course</Text>
            <Text style={s.course}>{data.courseTitle}</Text>
            <Text style={s.line}>
              at affiliated centre {data.franchiseCode} ({data.franchiseName})
              with {data.grade ?? "-"} grade · Duration {data.durationMonths}{" "}
              months · Issued {issued}
            </Text>
            <Text style={s.watermark}>ESV</Text>
            <View style={s.footer}>
              <View style={s.sigLine}>
                <Text style={s.sigName}>{data.signers[0]?.name}</Text>
                <Text style={s.sigTitle}>{data.signers[0]?.title}</Text>
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <View style={s.badges}>
                  {data.badges.map((b) =>
                    b.logoUrl ? (
                      <Image key={b.name} src={b.logoUrl} style={s.badgeImg} />
                    ) : (
                      <Text key={b.name} style={s.badgeText}>
                        {b.name}
                      </Text>
                    )
                  )}
                </View>
                <Text style={s.address}>{data.headOffice}</Text>
                <Text style={s.address}>
                  A unit of EduSkillVision Education Pvt. Ltd. Verify:{" "}
                  {data.verifyUrl}
                </Text>
              </View>
              <View style={{ width: 130, alignItems: "center" }}>
                <Image src={data.qrDataUrl} style={s.qr} />
                <View style={[s.sigLine, { marginTop: 6, width: 130 }]}>
                  <Text style={s.sigName}>{data.signers[1]?.name}</Text>
                  <Text style={s.sigTitle}>{data.signers[1]?.title}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
