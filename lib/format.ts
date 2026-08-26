export function formatKategori(kat: string | null | undefined): string {
  if (!kat) return "-";
  
  // Pisahkan berdasarkan koma jika ada banyak kategori (contoh: "u12-pi, u9-pi")
  const kats = kat.toString().split(",").map(k => k.trim());
  
  const formattedKats = kats.map(k => {
    const parts = k.toLowerCase().split("-");
    const prefix = parts[0] ? (parts[0].startsWith("u") ? parts[0].toUpperCase() : parts[0].charAt(0).toUpperCase() + parts[0].slice(1)) : "";
    let suffix = "";
    if (parts[1] === "pa") suffix = "Putra";
    else if (parts[1] === "pi") suffix = "Putri";
    else if (parts[1]) suffix = parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
    
    return suffix ? `${prefix} ${suffix}` : prefix;
  });

  return formattedKats.join(", ");
}
