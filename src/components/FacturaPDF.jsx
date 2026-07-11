
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  },
  infoCliente: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  infoRow: {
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
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#2563eb',
    padding: 10,
    borderRadius: 6,
    marginTop: 10,
  },
  tableHeaderText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 10,
    borderBottom: '1px solid #e2e8f0',
  },
  tableCell: {
    fontSize: 9,
    color: '#1e293b',
  },
  totalBox: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  totalText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  footer: {
    marginTop: 30,
    borderTop: '1px solid #e2e8f0',
    paddingTop: 15,
    textAlign: 'center',
    fontSize: 8,
    color: '#94a3b8',
  },
})

export function FacturaPDF({ pago, cliente, prestamo }) {
  const formatear = (v) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(v || 0)
  }

  const formatearFecha = (f) => {
    return new Date(f).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  }

  // Calcular cuota si es un préstamo con pagos
  const totalPagado = prestamo?.pagos?.reduce((sum, p) => sum + p.monto, 0) || 0
  const saldoPendiente = (prestamo?.total_a_pagar || 0) - totalPagado

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}> PrestApp</Text>
            <Text style={{ fontSize: 8, color: '#64748b' }}>NIT: 900.000.000-1</Text>
            <Text style={{ fontSize: 8, color: '#64748b' }}>Calle 123 #45-67, Bogotá</Text>
            <Text style={{ fontSize: 8, color: '#64748b' }}>Tel: 300 123 4567</Text>
          </View>
          <View style={{ textAlign: 'right' }}>
            <Text style={styles.title}>FACTURA DE PAGO</Text>
            <Text style={{ fontSize: 10, color: '#64748b' }}>N° {String(pago.id || '').slice(0, 8) || 'N/A'}</Text>
            <Text style={{ fontSize: 10, color: '#64748b' }}>
              Fecha: {formatearFecha(pago.fecha_pago)}
            </Text>
          </View>
        </View>

        {/* Datos del Cliente */}
        <View style={styles.infoCliente}>
          <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#2563eb', marginBottom: 8 }}>
            DATOS DEL CLIENTE
          </Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Nombre:</Text>
            <Text style={styles.value}>{cliente.nombre}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Cédula:</Text>
            <Text style={styles.value}>{cliente.cedula}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Teléfono:</Text>
            <Text style={styles.value}>{cliente.telefono}</Text>
          </View>
          {cliente.direccion && (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Dirección:</Text>
              <Text style={styles.value}>{cliente.direccion}</Text>
            </View>
          )}
        </View>

        {/* Detalle del Pago */}
        <View>
          <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#2563eb', marginBottom: 8 }}>
            DETALLE DEL PAGO
          </Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, { flex: 3 }]}>Concepto</Text>
            <Text style={[styles.tableHeaderText, { flex: 2, textAlign: 'right' }]}>Valor</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={[styles.tableCell, { flex: 3 }]}>
              Pago de cuota - Préstamo #{String(prestamo.id || '').slice(0, 8) || 'N/A'}
            </Text>
            <Text style={[styles.tableCell, { flex: 2, textAlign: 'right', fontWeight: 'bold' }]}>
              {formatear(pago.monto)}
            </Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={[styles.tableCell, { flex: 3 }]}>Método de pago</Text>
            <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>
              {pago.metodo_pago === 'efectivo' ? '💰 Efectivo' : 
               pago.metodo_pago === 'transferencia' ? '🏦 Transferencia' :
               pago.metodo_pago === 'nequi' ? '📱 Nequi' : '📱 Daviplata'}
            </Text>
          </View>
          {pago.notas && (
            <View style={styles.tableRow}>
              <Text style={[styles.tableCell, { flex: 3 }]}>Notas</Text>
              <Text style={[styles.tableCell, { flex: 2, textAlign: 'right' }]}>{pago.notas}</Text>
            </View>
          )}
        </View>

        {/* Resumen del Préstamo */}
        <View style={{ marginTop: 15 }}>
          <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#2563eb', marginBottom: 8 }}>
            RESUMEN DEL PRÉSTAMO
          </Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Monto inicial:</Text>
            <Text style={styles.value}>{formatear(prestamo.monto)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Intereses:</Text>
            <Text style={styles.value}>{formatear(prestamo.total_a_pagar - prestamo.monto)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Total a pagar:</Text>
            <Text style={styles.value}>{formatear(prestamo.total_a_pagar)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Total pagado:</Text>
            <Text style={[styles.value, { color: '#10b981' }]}>{formatear(totalPagado)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Saldo pendiente:</Text>
            <Text style={[styles.value, { color: '#ef4444', fontWeight: 'bold' }]}>
              {formatear(saldoPendiente)}
            </Text>
          </View>
        </View>

        {/* Total */}
        <View style={styles.totalBox}>
          <Text style={styles.totalText}>
            VALOR PAGADO: {formatear(pago.monto)}
          </Text>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Gracias por su pago • Este documento es un comprobante válido</Text>
          <Text>PrestApp - Gestión inteligente de préstamos</Text>
          <Text>www.prestapp.com</Text>
        </View>
      </Page>
    </Document>
  )
}