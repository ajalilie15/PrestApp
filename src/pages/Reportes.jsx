import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { getCurrentUserId } from '../lib/auth'
import { Calendar, Download, FileText, TrendingUp, DollarSign, Users, Clock } from 'lucide-react'
import { PDFViewer } from '@react-pdf/renderer'
import { ReportePDF } from '../components/ReportePDF'
import * as XLSX from 'xlsx'

function Reportes() {
  const [userId, setUserId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [reporte, setReporte] = useState(null)
  const [mostrarPDF, setMostrarPDF] = useState(false)

  const hoy = new Date()
  const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
  const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0)

  const [fechaDesde, setFechaDesde] = useState(primerDia.toISOString().split('T')[0])
  const [fechaHasta, setFechaHasta] = useState(ultimoDia.toISOString().split('T')[0])

  useEffect(() => {
    async function init() {
      const id = await getCurrentUserId()
      setUserId(id)
    }
    init()
  }, [])

  const formatear = (v) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(v || 0)
  }

  const formatearFecha = (f) => {
    return new Date(f).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  async function generarReporte() {
    if (!userId) {
      alert('Debes iniciar sesión')
      return
    }

    setLoading(true)
    setMostrarPDF(false)

    try {
      const { data: prestamos } = await supabase
        .from('prestamos')
        .select('*, clientes(nombre, cedula), pagos(*)')
        .eq('usuario_id', userId)
        .gte('fecha_inicio', fechaDesde)
        .lte('fecha_inicio', fechaHasta)

      const { data: pagos } = await supabase
        .from('pagos')
        .select('*, prestamos(cliente_id)')
        .eq('usuario_id', userId)
        .gte('fecha_pago', fechaDesde)
        .lte('fecha_pago', fechaHasta)

      let totalPrestado = 0
      let totalIntereses = 0
      let totalPagado = 0
      let cantidadPrestamos = prestamos?.length || 0
      let cantidadPagos = pagos?.length || 0

      prestamos?.forEach(p => {
        totalPrestado += p.monto || 0
        totalIntereses += (p.total_a_pagar - p.monto) || 0
      })

      pagos?.forEach(p => {
        totalPagado += p.monto || 0
      })

      const { data: clientes } = await supabase
        .from('clientes')
        .select('id, nombre')
        .eq('usuario_id', userId)

      const clientesMap = {}
      clientes?.forEach(c => {
        clientesMap[c.id] = c.nombre
      })

      const pagosConCliente = pagos?.map(p => ({
        ...p,
        cliente: clientesMap[p.prestamos?.cliente_id] || 'Sin cliente'
      })) || []

      const { data: prestamosActivos } = await supabase
        .from('prestamos')
        .select('total_a_pagar')
        .eq('usuario_id', userId)
        .eq('estado', 'activo')

      let pendienteActivos = 0
      prestamosActivos?.forEach(p => {
        pendienteActivos += p.total_a_pagar || 0
      })

      const totalPendienteCalculado = (totalPrestado + totalIntereses) - totalPagado

      setReporte({
        fechaDesde,
        fechaHasta,
        totalPrestado,
        totalIntereses,
        totalPagado,
        totalPendiente: totalPendienteCalculado,
        cantidadPrestamos,
        cantidadPagos,
        prestamos: prestamos || [],
        pagos: pagosConCliente,
        totalPrestamosActivos: prestamosActivos?.length || 0,
        pendienteActivos
      })

    } catch (error) {
      console.error('Error:', error)
      alert('Error al generar el reporte')
    }

    setLoading(false)
  }

  function exportarAExcel() {
    if (!reporte) {
      alert('Primero genera un reporte')
      return
    }

    const resumen = [
      ['REPORTE DE PRÉSTAMOS'],
      [`Período: ${formatearFecha(reporte.fechaDesde)} - ${formatearFecha(reporte.fechaHasta)}`],
      [],
      ['RESUMEN GENERAL'],
      ['Total Préstamos', reporte.cantidadPrestamos],
      ['Total Pagos', reporte.cantidadPagos],
      ['Préstamos Activos', reporte.totalPrestamosActivos],
      ['Total Prestado', reporte.totalPrestado],
      ['Total Intereses', reporte.totalIntereses],
      ['Total Pagado', reporte.totalPagado],
      ['Pendiente de Cobro', reporte.totalPendiente],
      [],
    ]

    const prestamosData = [
      ['PRÉSTAMOS DEL PERÍODO'],
      ['Cliente', 'Monto', 'Total a Pagar', 'Estado', 'Fecha Inicio']
    ]

    reporte.prestamos.forEach(p => {
      prestamosData.push([
        p.clientes?.nombre || 'Sin cliente',
        p.monto,
        p.total_a_pagar,
        p.estado === 'activo' ? 'Activo' : p.estado === 'pagado' ? 'Pagado' : 'Vencido',
        formatearFecha(p.fecha_inicio)
      ])
    })

    const pagosData = [
      [],
      ['PAGOS DEL PERÍODO'],
      ['Cliente', 'Monto', 'Método de Pago', 'Fecha']
    ]

    reporte.pagos.forEach(p => {
      pagosData.push([
        p.cliente,
        p.monto,
        p.metodo_pago === 'efectivo' ? 'Efectivo' :
        p.metodo_pago === 'transferencia' ? 'Transferencia' :
        p.metodo_pago === 'nequi' ? 'Nequi' : 'Daviplata',
        formatearFecha(p.fecha_pago)
      ])
    })

    const dataCompleta = [...resumen, ...prestamosData, ...pagosData]
    const wb = XLSX.utils.book_new()
    const ws = XLSX.utils.aoa_to_sheet(dataCompleta)
    ws['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Reporte')
    XLSX.writeFile(wb, `Reporte_${reporte.fechaDesde}_${reporte.fechaHasta}.xlsx`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-blue-500/30">
              📊
            </span>
            Reportes
          </h1>
          <p className="text-gray-500 mt-1">Genera reportes por rango de fechas</p>
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Calendar className="text-blue-500" size={20} />
          Seleccionar fechas
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={generarReporte}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition shadow-lg shadow-blue-500/30 font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <FileText size={20} />
                  Generar Reporte
                </>
              )}
            </button>
            
          </div>
        </div>
      </div>

      {reporte && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Préstamos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{reporte.cantidadPrestamos}</p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pagos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{reporte.cantidadPagos}</p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Prestado</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">{formatear(reporte.totalPrestado)}</p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Pagado</p>
              <p className="text-3xl font-bold text-emerald-600 mt-1">{formatear(reporte.totalPagado)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Intereses</p>
              <p className="text-3xl font-bold text-purple-600 mt-1">{formatear(reporte.totalIntereses)}</p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pendiente de Cobro</p>
              <p className="text-3xl font-bold text-amber-600 mt-1">{formatear(reporte.totalPendiente)}</p>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Préstamos Activos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{reporte.totalPrestamosActivos}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 justify-end">
            <button
              onClick={() => setMostrarPDF(true)}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 rounded-2xl hover:from-emerald-600 hover:to-teal-600 transition shadow-lg shadow-emerald-500/30 font-semibold flex items-center gap-2"
            >
              <Download size={20} />
              Descargar PDF
            </button>
            <button
              onClick={exportarAExcel}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition shadow-lg shadow-blue-500/30 font-semibold flex items-center gap-2"
            >
              <FileText size={20} />
              Exportar a Excel
            </button>
          </div>

          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
              <h3 className="font-bold text-gray-700">Préstamos en el período</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Cliente</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Monto</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Total</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Estado</th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reporte.prestamos.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-4 py-8 text-center text-gray-500">
                        No hay préstamos en este período
                      </td>
                    </tr>
                  ) : (
                    reporte.prestamos.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{p.clientes?.nombre || 'Sin cliente'}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatear(p.monto)}</td>
                        <td className="px-4 py-3 text-sm font-bold text-gray-900">{formatear(p.total_a_pagar)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            p.estado === 'activo' ? 'bg-green-100 text-green-700' :
                            p.estado === 'pagado' ? 'bg-blue-100 text-blue-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {p.estado === 'activo' ? 'Activo' : p.estado === 'pagado' ? 'Pagado' : 'Vencido'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatearFecha(p.fecha_inicio)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {reporte.pagos.length > 0 && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <h3 className="font-bold text-gray-700">Pagos en el período</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Cliente</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Monto</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Método</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-gray-500 uppercase">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {reporte.pagos.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{p.cliente}</td>
                        <td className="px-4 py-3 text-sm font-bold text-emerald-600">{formatear(p.monto)}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {p.metodo_pago === 'efectivo' ? '💰 Efectivo' :
                           p.metodo_pago === 'transferencia' ? '🏦 Transferencia' :
                           p.metodo_pago === 'nequi' ? '📱 Nequi' : '📱 Daviplata'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{formatearFecha(p.fecha_pago)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {mostrarPDF && reporte && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl h-[90vh] p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">📄 Reporte PDF</h2>
              <button
                onClick={() => setMostrarPDF(false)}
                className="bg-red-500 text-white px-4 py-2 rounded-xl hover:bg-red-600 transition"
              >
                Cerrar
              </button>
            </div>
            <div className="w-full h-[calc(90vh-80px)]">
              <PDFViewer width="100%" height="100%">
                <ReportePDF
                  reporte={reporte}
                  formatear={formatear}
                  formatearFecha={formatearFecha}
                />
              </PDFViewer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Reportes