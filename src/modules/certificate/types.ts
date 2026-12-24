export interface CertRenderData {
  serial: string;
  enrollmentNo: string;
  studentName: string;
  fatherName: string | null;
  courseTitle: string;
  grade: string | null;
  durationMonths: number;
  franchiseCode: string;
  franchiseName: string;
  issuedAt: string;
  verifyUrl: string;
  qrDataUrl: string;
  badges: { name: string; logoUrl: string | null }[];
  signers: { name: string; title: string }[]; // [0]=coordinator, [1]=CEO
  headOffice: string;
}
