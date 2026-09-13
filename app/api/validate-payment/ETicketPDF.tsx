import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 30,
    alignItems: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    border: '2pt solid #DC2626', // red-600
    borderRadius: 10,
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    position: 'relative',
  },
  header: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 5,
    textAlign: 'center',
  },
  subHeader: {
    fontSize: 12,
    color: '#4B5563',
    marginBottom: 20,
    textAlign: 'center',
  },
  row: {
    display: 'flex',
    flexDirection: 'row',
    width: '100%',
    marginBottom: 10,
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 10,
    color: '#6B7280',
    width: 100,
  },
  value: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    textAlign: 'right',
  },
  qrContainer: {
    marginTop: 20,
    marginBottom: 10,
    padding: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  qrCode: {
    width: 120,
    height: 120,
  },
  footerText: {
    fontSize: 9,
    color: '#9CA3AF',
    marginTop: 20,
    textAlign: 'center',
  }
});

export const ETicketPDF = ({ participant, qrDataUrl }: { participant: any, qrDataUrl: string }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.header}>SANGSAKALA E-TICKET</Text>
        <Text style={styles.subHeader}>Simpan tiket ini untuk registrasi ulang</Text>
        
        <View style={styles.row}>
          <Text style={styles.label}>ID Peserta</Text>
          <Text style={styles.value}>{participant['ID Peserta'] || '-'}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Nama Peserta</Text>
          <Text style={styles.value}>{participant['Nama Atlet'] || participant['Name'] || participant['Nama Peserta'] || participant['Nama'] || '-'}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Kategori</Text>
          <Text style={styles.value}>{participant['Kategori'] || '-'}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Asal Kontingen</Text>
          <Text style={styles.value}>{participant['Asal Kontingen'] || participant['Kontingen'] || participant['Klub'] || '-'}</Text>
        </View>

        {Boolean(participant['Asal Sekolah'] || participant['asalSekolah']) && (
          <View style={styles.row}>
            <Text style={styles.label}>Asal Sekolah</Text>
            <Text style={styles.value}>{participant['Asal Sekolah'] || participant['asalSekolah'] || '-'}</Text>
          </View>
        )}

        {Boolean(participant['Provinsi'] || participant['Kabupaten/Kota']) && (
          <View style={styles.row}>
            <Text style={styles.label}>Wilayah</Text>
            <Text style={styles.value}>
              {[participant['Kabupaten/Kota'], participant['Provinsi']]
                .filter((v) => Boolean(v) && v !== '-')
                .join(', ') || '-'}
            </Text>
          </View>
        )}

        <View style={styles.row}>
          <Text style={styles.label}>Order ID</Text>
          <Text style={styles.value}>{participant['Order ID'] || '-'}</Text>
        </View>

        <View style={styles.qrContainer}>
          {qrDataUrl ? <Image src={qrDataUrl} style={styles.qrCode} /> : <Text>QR Error</Text>}
        </View>
        
        <Text style={styles.footerText}>Tunjukkan QR Code ini pada saat melakukan Check-in / Absen</Text>
      </View>
    </Page>
  </Document>
);
