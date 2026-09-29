import jsPDF from 'jspdf'

export interface ReceiptItem {
  name: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface ReceiptData {
  saleId: number | string
  date: string
  seller?: string
  items: ReceiptItem[]
  total: number
  amountPaid?: number | null
  changeGiven?: number | null
}

/**
 * Genera y descarga un recibo de venta en PDF (formato ticket 80mm).
 */
export function generateReceiptPdf(data: ReceiptData) {
  const doc = new jsPDF({ unit: 'mm', format: [80, 250] })
  let y = 10
  const W = 80
  const left = 4
  const right = W - 4

  const text = (t: string, gap = 5) => {
    doc.text(t, left, y)
    y += gap
  }
  const rule = () => {
    doc.line(left, y, right, y)
    y += 4
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  text('BIOCLINICS FARMACIA')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  text('Recibo de venta', 4)
  text(`Venta #${data.saleId}`, 4)
  text(`Fecha: ${new Date(data.date).toLocaleString('es-BO')}`, 4)
  if (data.seller) text(`Vendedor: ${data.seller}`, 4)
  y += 1
  rule()

  doc.setFont('helvetica', 'bold')
  text('Producto', 4)
  doc.setFont('helvetica', 'normal')
  data.items.forEach((it) => {
    const name = it.name.length > 28 ? it.name.slice(0, 28) : it.name
    text(name, 4)
    text(`  ${it.quantity} x Bs ${it.unitPrice.toFixed(2)}   = Bs ${it.subtotal.toFixed(2)}`, 5)
  })

  y += 1
  rule()
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  text(`TOTAL: Bs ${data.total.toFixed(2)}`)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  if (data.amountPaid != null) text(`Recibido: Bs ${Number(data.amountPaid).toFixed(2)}`, 4)
  if (data.changeGiven != null) text(`Vuelto: Bs ${Number(data.changeGiven).toFixed(2)}`, 5)
  y += 3
  text('¡Gracias por su compra!', 4)

  doc.save(`recibo-venta-${data.saleId}.pdf`)
}
