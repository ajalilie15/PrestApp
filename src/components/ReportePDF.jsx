import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
  },
  header: {
    marginBottom: 30,
    borderBottom: '2px solid #2563eb',
    paddingBottom: 15,
  },
  logo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 5,
  },
  subtitle: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2563eb',
    marginTop: 15,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  label: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: 'bold',
  },
  value: {
    fontSize: 10,
    color: '#1e293b',
  },
  valueBold: {
    fontSize: 10,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#2563eb',
    padding: 8,
    borderRadius: 4,
    marginTop: 10,
  },
  tableHeaderText: {
    color: 'white',
    fontSize: 8,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 6,
    borderBottom: '1px solid #e2e8f0',
  },
  tableRowEven: {
    flexDirection: 'row',
    padding: 6,
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
  },
  tableCell: {
    fontSize: 8,
    color: '#1e293b',
  },
  tableCellBold: {
    fontSize: 8,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  footer: {
    marginTop: 30,
    borderTop: '1px solid #e2e8f0',
    paddingTop: 15,
    textAlign: 'center',
    fontSize: 8,
    color: '#94a3b8',
  },
  summaryBox: {
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    marginBottom: 10,
  },
})

export function ReportePDF({ reporte, formatear, formatearFecha }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>PrestApp</Text>
          <Text style={styles.title}>Reporte de Préstamos</Text>
          <Text style={styles.subtitle}>
            Período: {formatearFecha(reporte.fechaDesde)} - {formatearFecha(reporte.fechaHasta)}
          </Text>
        </View>

        {/* Resumen General */}
        <Text style={styles.sectionTitle}>Resumen General</Text>
        <View style={styles.summaryBox}>
          <View style={styles.row}>
            <Text style={styles.label}>Total de Préstamos:</Text>
            <Text style={styles.valueBold}>{reporte.cantidadPrestamos}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total de Pagos:</Text>
            <Text style={styles.valueBold}>{reporte.cantidadPagos}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Préstamos Activos:</Text>
            <Text style={styles.valueBold}>{reporte.totalPrestamosActivos}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total Prestado:</Text>
            <Text style={{ fontSize: 12, color: '#2563eb', fontWeight: 'bold' }}>
              {formatear(reporte.totalPrestado)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total Intereses:</Text>
            <Text style={{ fontSize: 12, color: '#7c3aed', fontWeight: 'bold' }}>
              {formatear(reporte.totalIntereses)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total Pagado:</Text>
            <Text style={{ fontSize: 12, color: '#10b981', fontWeight: 'bold' }}>
              {formatear(reporte.totalPagado)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Pendiente de Cobro:</Text>
            <Text style={{ fontSize: 12, color: '#f59e0b', fontWeight: 'bold' }}>
              {formatear(reporte.totalPendiente)}
            </Text>
          </View>
        </View>

        {/* Lista de préstamos */}
        <Text style={styles.sectionTitle}>📋 Préstamos del Período</Text>
        {reporte.prestamos.length === 0 ? (
          <Text style={styles.value}>No hay préstamos en este período</Text>
        ) : (
          <>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 3 }]}>Cliente</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Monto</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Total</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Estado</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Fecha</Text>
            </View>
            {reporte.prestamos.map((p, index) => (
              <View key={p.id} style={index % 2 === 0 ? styles.tableRow : styles.tableRowEven}>
                <Text style={[styles.tableCell, { flex: 3 }]}>{p.clientes?.nombre || 'Sin cliente'}</Text>
                <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>{formatear(p.monto)}</Text>
                <Text style={[styles.tableCellBold, { flex: 2, textAlign: 'right' }]}>{formatear(p.total_a_pagar)}</Text>
                <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>
                  {p.estado === 'activo' ? 'Activo' : p.estado === 'pagado' ? 'Pagado' : 'Vencido'}
                </Text>
                <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>{formatearFecha(p.fecha_inicio)}</Text>
              </View>
            ))}
          </>
        )}

        {/* Lista de pagos */}
        {reporte.pagos.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>💳 Pagos del Período</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { flex: 3 }]}>Cliente</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Monto</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Método</Text>
              <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Fecha</Text>
            </View>
            {reporte.pagos.map((p, index) => (
              <View key={p.id} style={index % 2 === 0 ? styles.tableRow : styles.tableRowEven}>
                <Text style={[styles.tableCell, { flex: 3 }]}>{p.cliente}</Text>
                <Text style={[styles.tableCellBold, { flex: 2, textAlign: 'right', color: '#10b981' }]}>
                  {formatear(p.monto)}
                </Text>
                <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>
                  {p.metodo_pago === 'efectivo' ? 'Efectivo' :
                   p.metodo_pago === 'transferencia' ? 'Transferencia' :
                   p.metodo_pago === 'nequi' ? 'Nequi' : 'Daviplata'}
                </Text>
                <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>{formatearFecha(p.fecha_pago)}</Text>
              </View>
            ))}
          </>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Reporte generado desde PrestApp</Text>
          <Text>www.prestapp.com</Text>
        </View>
      </Page>
    </Document>
  )
}