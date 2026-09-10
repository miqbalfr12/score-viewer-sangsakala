export const KUMPULAN_SHEET: Record<string, {nama: string; id: string}> = {
 "u9-pa": {
  nama: "U9 Putra",
  id: "1KTwsvCBCCTvLkc4uMrqUQ-num83e-UF2CM77hi_CN0M",
 },
 "u9-pi": {
  nama: "U9 Putri",
  id: "10tweHIJH-nUpuJmQ5uNZ0r2XlQGOEMMhyCQh4e3lg3M",
 },
 "u12-pa": {
  nama: "U12 Putra",
  id: "1zDuNLaFuKgLoRDiZFO48iUp04hHi0zkvkpRwVOApcek",
 },
 "u12-pi": {
  nama: "U12 Putri",
  id: "1g1w9rUuUyvInVM0ZHRmTQLoC3d0mE53fD1glYM_EZt4",
 },
 "u15-pa": {
  nama: "U15 Putra",
  id: "1VdhLbrohzZvSAMPHs_5Gh-AHJXWnOMgwrjlHjPei2HQ",
 },
 "u15-pi": {
  nama: "U15 Putri",
  id: "1-vY96I_WsE1XF97HQsWAtJnP0iE954lytpDnsUYCGMw",
 },
 "dewasa-pa": {
  nama: "Dewasa Putra",
  id: "1ykKOxSX9QTfNXex0r233CfQaa6O0rzEbcuDk4C3PyCo",
 },
 "dewasa-pi": {
  nama: "Dewasa Putri",
  id: "11G9zzIruR4PKPX-4f6N2GEJOQ6tn2DQvJTADEJexFuw",
 },
 // Simulasi Scoring hanya aktif jika NEXT_PUBLIC_SHOW_DEMO=true (lokal dev)
 ...(process.env.NEXT_PUBLIC_SHOW_DEMO === "true"
  ? {
     "demo-template": {
      nama: "Simulasi Scoring",
      id: "1V2XN00xubViTBSM6Pca71N9m0Leitsxt4G_yRqbNQXg",
     },
    }
  : {}),
//  "demo-template-dua": {
//   nama: "Simulasi Scoring Dua",
//   id: "1OlZyhGcEEfJKK0YfeLdXfRc9Pdi0kxeStl9p7agJSLk",
//  },
};

