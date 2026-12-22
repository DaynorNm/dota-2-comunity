export function Avatar({ url, lado }: { url: string | null; lado: number }) {
  const medidas = { width: lado, height: lado }
  return url ? (
    <img src={url} alt="" {...medidas} style={medidas} className="shrink-0 bg-panel object-cover" />
  ) : (
    <span style={medidas} className="block shrink-0 bg-linea" />
  )
}
