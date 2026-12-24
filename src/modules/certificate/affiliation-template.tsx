import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { AffiliationRenderData } from "./render-affiliation";

const s = StyleSheet.create({
  page: { backgroundColor: "#F7F5F0" },
  frame: { margin: 14, border: "3 solid #C9A227", flexGrow: 1, padding: 8 },
  inner: {
    border: "1 solid #0A2540",
    flexGrow: 1,
    padding: 22,
    position: "relative",
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  corner: { fontSize: 7.5, color: "#0A2540" },
  wordmark: {
    fontSize: 18,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    marginTop: 8,
    textAlign: "center",
  },
  tagline: {
    fontSize: 7,
    letterSpacing: 2,
    color: "#B08A1E",
    marginTop: 2,
    textAlign: "center",
  },
  ngo: { fontSize: 8, color: "#333333", marginTop: 6, textAlign: "center" },
  title: {
    fontSize: 24,
    fontFamily: "Times-Bold",
    letterSpacing: 4,
    color: "#0A2540",
    textAlign: "center",
    marginTop: 14,
  },
  sub: {
    fontSize: 9,
    fontStyle: "italic",
    color: "#333333",
    textAlign: "center",
    marginTop: 6,
  },
  name: {
    fontSize: 20,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    textAlign: "center",
    marginTop: 8,
  },
  line: { fontSize: 9, color: "#333333", textAlign: "center", marginTop: 4 },
  chip: {
    fontSize: 10,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    borderWidth: 1,
    borderColor: "#0A2540",
    borderRadius: 10,
    padding: 4,
    textAlign: "center",
    marginTop: 10,
    marginLeft: 160,
    marginRight: 160,
  },
  watermark: {
    position: "absolute",
    top: 260,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 110,
    fontFamily: "Times-Bold",
    color: "#0A2540",
    opacity: 0.05,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 20,
  },
  sigLine: {
    borderTop: "1 solid #0A2540",
    width: 120,
    paddingTop: 3,
    textAlign: "center",
  },
  sigName: { fontSize: 8, fontFamily: "Times-Bold", color: "#0A2540" },
  sigTitle: { fontSize: 7, color: "#555555" },
  badges: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  badgeImg: { width: 28, height: 28 },
  badgeText: {
    fontSize: 6,
    color: "#0A2540",
    borderWidth: 0.5,
    borderColor: "#C9A227",
    borderRadius: 3,
    padding: 2,
    maxWidth: 60,
    textAlign: "center",
  },
  qr: { width: 52, height: 52 },
  address: { fontSize: 6.5, color: "#555555", textAlign: "center", marginTop: 5 },
});

export function AffiliationCertificateV1({
  data,
}: {
  data: AffiliationRenderData;
}) {
  const issued = new Date(data.issuedAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const valid = new Date(data.validUntil).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <Document title={`Affiliation Certificate ${data.serial}`}>
      <Page size="A4" orientation="portrait" style={s.page}>
        <View style={s.frame}>
          <View style={s.inner}>
            <View style={s.row}>
              <Text style={s.corner}>Certificate No. {data.serial}</Text>
              <Text style={s.corner}>Franchise Code: {data.franchiseCode}</Text>
            </View>
            <Text style={s.wordmark}>EDUSKILLVISION</Text>
            <Text style={s.tagline}>EMPOWERING SKILLS, SHAPING FUTURES</Text>
            <Text style={s.ngo}>
              Run under Maa Mahamaya Shivam Samaj Seva Samiti
            </Text>
            <Text style={s.title}>CERTIFICATE OF AFFILIATION</Text>
            <Text style={s.sub}>Certified that</Text>
            <Text style={s.name}>{data.instituteName}</Text>
            <Text style={s.line}>Centre Manager: {data.ownerName}</Text>
            <Text style={s.line}>
              {data.address}, {data.city}, {data.state}
            </Text>
            <Text style={s.sub}>
              runs the authorized affiliated centre of EduSkillVision
            </Text>
            <Text style={s.chip}>{data.franchiseCode}</Text>
            <Text style={s.line}>
              Valid from {issued} to {valid}
            </Text>
            <Text style={s.watermark}>ESV</Text>
            <View style={s.footer}>
              <View style={s.sigLine}>
                <Text style={s.sigName}>Centre Manager</Text>
                <Text style={s.sigTitle}>Authorized Signatory</Text>
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <View style={s.badges}>
                  {data.badges.slice(0, 5).map((b) =>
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
                <Text style={s.address}>Verify: {data.verifyUrl}</Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={data.qrDataUrl} style={s.qr} />
                <View style={[s.sigLine, { marginTop: 6 }]}>
                  <Text style={s.sigName}>Mr. Ajay Kumar Gupta</Text>
                  <Text style={s.sigTitle}>Director Digitally Signed</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
