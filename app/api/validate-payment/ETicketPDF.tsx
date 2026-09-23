import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF', // Clean white background for printing (saves ink)
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    border: '1.5pt solid #CBD5E1', // Elegant outline border
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
  // Top Header Banner
  topBanner: {
    backgroundColor: '#B91C1C', // Deep crimson red
    paddingVertical: 14,
    paddingHorizontal: 20,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eventBadge: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FECACA',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  passTag: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  passTagText: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#B91C1C',
    letterSpacing: 1,
  },

  // Main Content
  body: {
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },

  // Athlete Primary Header
  athleteName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 4,
  },
  contingentName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#DC2626',
    textAlign: 'center',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Pill Badges Row
  pillContainer: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 16,
  },
  categoryBadge: {
    backgroundColor: '#FEF2F2',
    border: '1pt solid #FECACA',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#991B1B',
  },
  idBadge: {
    backgroundColor: '#F1F5F9',
    border: '1pt solid #E2E8F0',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  idText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#334155',
  },

  // Big Prominent QR Box (Core Element)
  qrOuterWrapper: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    border: '1.5pt solid #E2E8F0',
    padding: 14,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: 16,
  },
  qrImage: {
    width: 210,
    height: 210,
  },
  qrInstruction: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#475569',
    marginTop: 8,
    textAlign: 'center',
    letterSpacing: 0.3,
  },

  // Info Grid / Details Table
  infoBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    border: '1pt solid #E2E8F0',
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  infoRow: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottom: '0.5pt solid #F1F5F9',
  },
  infoRowLast: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  infoLabel: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: 'bold',
  },
  infoValue: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#0F172A',
    textAlign: 'right',
    flex: 1,
    marginLeft: 10,
  },

  // Ticket Cut Line / Perforation Effect
  cutLineContainer: {
    width: '100%',
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cutLine: {
    flex: 1,
    borderBottom: '1pt dashed #CBD5E1',
  },
  cutNotice: {
    fontSize: 8,
    color: '#94A3B8',
    marginHorizontal: 8,
    fontStyle: 'italic',
  },

  // Footer Note
  footerText: {
    fontSize: 8,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 1.3,
  },
});

export const ETicketPDF = ({ participant, qrDataUrl, eventName }: { participant: any, qrDataUrl: string, eventName?: string }) => {
  const athleteName = participant['Nama Atlet'] || participant['Name'] || participant['Nama Peserta'] || participant['Nama'] || '-';
  const categoryName = participant['Kategori'] || '-';
  const contingent = participant['Asal Kontingen'] || participant['Kontingen'] || participant['Klub'] || '-';
  const uniqueId = participant['ID Peserta'] || '-';
  const orderId = participant['Order ID'] || '-';
  const school = participant['Asal Sekolah'] || participant['asalSekolah'] || '';
  const prov = participant['Provinsi'] && participant['Provinsi'] !== '-' ? participant['Provinsi'] : '';
  const kab = participant['Kabupaten/Kota'] && participant['Kabupaten/Kota'] !== '-' ? participant['Kabupaten/Kota'] : '';
  const region = [kab, prov].filter(Boolean).join(', ');
  const displayEventName = (eventName || participant['eventName'] || 'INDONESIA HORSEBOW COMPETITION 2026').toUpperCase();

  const isOfficial =
    categoryName.toLowerCase().includes('official') ||
    categoryName.toLowerCase().includes('pendamping') ||
    Boolean(participant.isOfficial);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.card}>
          {/* Top Header Banner */}
          <View style={styles.topBanner}>
            <View>
              <Text style={styles.eventBadge}>{displayEventName}</Text>
              <Text style={styles.eventTitle}>OFFICIAL E-TICKET PASS</Text>
            </View>
            <View style={styles.passTag}>
              <Text style={styles.passTagText}>{isOfficial ? 'OFFICIAL' : 'ATLET'}</Text>
            </View>
          </View>

          {/* Ticket Body */}
          <View style={styles.body}>
            {/* Athlete / Participant Name */}
            <Text style={styles.athleteName}>{athleteName}</Text>
            <Text style={styles.contingentName}>{contingent}</Text>

            {/* Badges */}
            <View style={styles.pillContainer}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{categoryName}</Text>
              </View>
              <View style={styles.idBadge}>
                <Text style={styles.idText}>ID: {uniqueId}</Text>
              </View>
            </View>

            {/* Big Prominent QR Scanner Box */}
            <View style={styles.qrOuterWrapper}>
              {qrDataUrl ? (
                <Image src={qrDataUrl} style={styles.qrImage} />
              ) : (
                <Text style={{ fontSize: 10, color: '#DC2626' }}>QR Code Tidak Tersedia</Text>
              )}
              <Text style={styles.qrInstruction}>SCAN QR CODE DI MEJA REGISTRASI UNTUK ABSENSI</Text>
            </View>

            {/* Perforation Line */}
            <View style={styles.cutLineContainer}>
              <View style={styles.cutLine} />
              <Text style={styles.cutNotice}>INFORMASI LENGKAP PENDAFTARAN</Text>
              <View style={styles.cutLine} />
            </View>

            {/* Detail Information Box */}
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Order ID</Text>
                <Text style={styles.infoValue}>{orderId}</Text>
              </View>

              {Boolean(school) && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Asal Sekolah</Text>
                  <Text style={styles.infoValue}>{school}</Text>
                </View>
              )}

              {Boolean(region) && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Wilayah</Text>
                  <Text style={styles.infoValue}>{region}</Text>
                </View>
              )}

              <View style={styles.infoRowLast}>
                <Text style={styles.infoLabel}>Status</Text>
                <Text style={[styles.infoValue, { color: '#16A34A' }]}>TERVALIDASI / LUNAS</Text>
              </View>
            </View>

            {/* Footer Guidance */}
            <Text style={styles.footerText}>
              Harap simpan file PDF ini atau cetak fisik untuk ditunjukkan ke panitia saat check-in di venue pertandingan.
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
};

