import jsPDF from 'jspdf'
import type { ReportSummary } from '../types/api'

const money = (n: number) => `Bs ${Number(n ?? 0).toFixed(2)}`

/**
 * Genera y descarga un PDF (A4) con el reporte estadístico de ventas.
 */
export function generateReportPdf(report: ReportSummary) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = 210
  const pageH = 297
  const left = 14
  const right = pageW - 14
  let y = 16

  const ensureSpace = (needed: number) => {
    if (y + needed > pageH - 14) {
      doc.addPage()
      y = 16
    }
  }

  // Encabezado
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text('Bioclinics Farmacia', left, y)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  y += 6
  doc.text('Reporte estadístico de ventas', left, y)
  y += 5
  doc.setFontSize(9)
  doc.setTextColor(110)
  doc.text(
    `Período: ${report.period.from} a ${report.period.to}   ·   Generado: ${new Date().toLocaleString('es-BO')}`,
    left,
    y,
  )
  doc.setTextColor(0)
  y += 4
  doc.setDrawColor(200)
  doc.line(left, y, right, y)
  y += 8

  // Totales
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Resumen', left, y)
  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  const totals: [string, string][] = [
    ['Ingresos totales', money(report.totals.revenue)],
    ['Ganancia bruta', money(report.totals.grossProfit)],
    ['Margen', `${report.totals.margin}%`],
    ['N° de ventas', String(report.totals.salesCount)],
    ['Ticket promedio', money(report.totals.avgTicket)],
    ['Unidades vendidas', String(report.totals.unitsSold)],
  ]
  totals.forEach(([k, v], i) => {
    const colX = left + (i % 2) * 95
    if (i % 2 === 0 && i > 0) y += 7
    doc.setTextColor(110)
    doc.text(k, colX, y)
    doc.setTextColor(0)
    doc.setFont('helvetica', 'bold')
    doc.text(v, colX + 45, y)
    doc.setFont('helvetica', 'normal')
  })
  y += 9
  doc.setFontSize(9)
  doc.setTextColor(report.comparison.growth >= 0 ? 22 : 190, report.comparison.growth >= 0 ? 120 : 30, 40)
  doc.text(
    `Crecimiento vs período anterior (${report.previousPeriod.from} a ${report.previousPeriod.to}): ${report.comparison.growth >= 0 ? '+' : ''}${report.comparison.growth}%`,
    left,
    y,
  )
  doc.setTextColor(0)
  y += 9

  // Helper de tabla simple
  const drawTable = (
    title: string,
    headers: string[],
    rows: (string | number)[][],
    colWidths: number[],
  ) => {
    ensureSpace(16)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(title, left, y)
    y += 5
    doc.setFontSize(9)
    // cabecera
    let x = left
    doc.setFillColor(46, 73, 153)
    doc.setTextColor(255)
    doc.rect(left, y - 4, right - left, 6, 'F')
    headers.forEach((h, i) => {
      const align = i === 0 ? 'left' : 'right'
      const tx = i === 0 ? x + 1.5 : x + colWidths[i] - 1.5
      doc.text(String(h), tx, y, { align })
      x += colWidths[i]
    })
    doc.setTextColor(0)
    doc.setFont('helvetica', 'normal')
    y += 5
    if (rows.length === 0) {
      doc.setTextColor(140)
      doc.text('Sin datos en el período.', left + 1.5, y)
      doc.setTextColor(0)
      y += 6
      return
    }
    rows.forEach((row, r) => {
      ensureSpace(7)
      if (r % 2 === 1) {
        doc.setFillColor(244, 246, 252)
        doc.rect(left, y - 4, right - left, 6, 'F')
      }
      let cx = left
      row.forEach((cell, i) => {
        const align = i === 0 ? 'left' : 'right'
        const tx = i === 0 ? cx + 1.5 : cx + colWidths[i] - 1.5
        doc.text(String(cell), tx, y, { align, maxWidth: colWidths[i] - 3 })
        cx += colWidths[i]
      })
      y += 6
    })
    y += 6
  }

  const colsProd = [96, 30, 50]
  drawTable(
    'Productos más vendidos',
    ['Producto', 'Cant.', 'Ingreso'],
    report.topProducts.map((p) => [p.name, p.quantity, money(p.amount)]),
    colsProd,
  )
  drawTable(
    'Productos menos vendidos',
    ['Producto', 'Cant.', 'Ingreso'],
    report.bottomProducts.map((p) => [p.name, p.quantity, money(p.amount)]),
    colsProd,
  )
  drawTable(
    'Ventas por categoría',
    ['Categoría', 'Cant.', 'Ingreso'],
    report.byCategory.map((c) => [c.category, c.quantity, money(c.amount)]),
    colsProd,
  )
  drawTable(
    'Ventas por marca',
    ['Marca', 'Cant.', 'Ingreso'],
    report.byBrand.map((b) => [b.brand, b.quantity, money(b.amount)]),
    colsProd,
  )
  drawTable(
    'Ventas por vendedor',
    ['Vendedor', 'Ventas', 'Ingreso'],
    report.byUser.map((u) => [u.userName, u.salesCount, money(u.amount)]),
    colsProd,
  )

  doc.save(`reporte-ventas-${report.period.from}_a_${report.period.to}.pdf`)
}
