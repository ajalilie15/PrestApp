import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { getCurrentUserId } from '../lib/auth'
import { DollarSign, Plus, Clock } from 'lucide-react'
import { PDFViewer } from '@react-pdf/renderer'
import { FacturaPDF } from '../components/FacturaPDF'

function Prestamos() {
  const [prestamos, setPrestamos] = useState([])
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState(null)
  
  const [clienteId, setClienteId] = useState('')
  const [monto, setMonto] = useState('')
  const [tasaInteres, setTasaInteres] = useState(18)
  const [plazoMeses, setPlazoMeses] = useState(1)
  const [totalCalcular, setTotalCalcular] = useState(0)

  const [mostrarModalPago, setMostrarModalPago] = useState(false)
  const [prestamoSeleccionado, setPrestamoSeleccionado] = useState(null)
  const [montoPago, setMontoPago] = useState('')
  const [metodoPago, setMetodoPago] = useState('efectivo')
  const [notasPago, setNotasPago] = useState('')
  const [cargandoPago, setCargandoPago] = useState(false)

  const [facturaVisible, setFacturaVisible] = useState(false)
  const [pagoSeleccionado, setPagoSeleccionado] = useState(null)

  useEffect(() => {
    async function init() {
      try {
        const id = await getCurrentUserId()
        console.log('UserId obtenido:', id)
        if (id) {
          setUserId(id)
          await cargarPrestamos(id)
          await cargarClientes(id)
        } else {
          console.error('No se pudo obtener el userId')
        }
      } catch (error) {
        console.error('Error en init:', error)
      }
    }
    init()
  }, [])

  useEffect(() => {
    const montoNum = parseFloat(monto) || 0
    const interes = tasaInteres / 100
    const total = montoNum * (1 + interes * plazoMeses)
    setTotalCalcular(total)
  }, [monto, tasaInteres, plazoMeses])

  async function cargarClientes(uid) {
    try {
      const { data, error } = await supabase
        .from('clientes')
        .select('id, nombre, cedula')
        .eq('usuario_id', uid)
        .order('nombre')
      
      if (error) {
        console.error('Error cargando clientes:', error)
      } else {
        setClientes(data || [])
      }
    } catch (error) {
      console.error('Error en cargarClientes:', error)
    }
  }

  async function cargarPrestamos(uid) {
    setLoading(true)
    try {
      // Primero cargar los préstamos
      const { data: prestamosData, error: prestamosError } = await supabase
        .from('prestamos')
        .select('*')
        .eq('usuario_id', uid)
        .order('created_at', { ascending: false })

      if (prestamosError) {
        console.error('Error cargando préstamos:', prestamosError)
        setPrestamos([])
        setLoading(false)
        return
      }

      // Luego cargar clientes y pagos por separado
      const prestamosConDatos = await Promise.all(
        (prestamosData || []).map(async (prestamo) => {
          // Obtener cliente
          const { data: clienteData } = await supabase
            .from('clientes')
            .select('nombre, cedula')
            .eq('id', prestamo.cliente_id)
            .single()

          // Obtener pagos
          const { data: pagosData } = await supabase
            .from('pagos')
            .select('*')
            .eq('prestamo_id', prestamo.id)
            .order('fecha_pago', { ascending: true })

          return {
            ...prestamo,
            clientes: clienteData || { nombre: 'Sin cliente', cedula: '' },
            pagos: pagosData || []
          }
        })
      )

      setPrestamos(prestamosConDatos)
    } catch (error) {
      console.error('Error en cargarPrestamos:', error)
      setPrestamos([])
    }
    setLoading(false)
  }

  async function crearPrestamo(e) {
    e.preventDefault()
    if (!clienteId || !monto || monto <= 0) {
      alert('Selecciona un cliente y un monto válido')
      return
    }

    const montoNum = parseFloat(monto)
    const fechaInicio = new Date()
    const fechaFin = new Date()
    fechaFin.setMonth(fechaFin.getMonth() + plazoMeses)

    const nuevoPrestamo = {
      cliente_id: parseInt(clienteId),
      monto: montoNum,
      tasa_interes: tasaInteres,
      plazo_meses: plazoMeses,
      total_a_pagar: totalCalcular,
      fecha_inicio: fechaInicio.toISOString().split('T')[0],
      fecha_fin: fechaFin.toISOString().split('T')[0],
      estado: 'activo',
      usuario_id: userId
    }

    const { error } = await supabase.from('prestamos').insert([nuevoPrestamo])
    if (error) {
      alert('Error: ' + error.message)
    } else {
      setClienteId('')
      setMonto('')
      setPlazoMeses(1)
      setTotalCalcular(0)
      cargarPrestamos(userId)
    }
  }

  async function cambiarEstado(id, nuevoEstado) {
    await supabase
      .from('prestamos')
      .update({ estado: nuevoEstado })
      .eq('id', id)
    cargarPrestamos(userId)
  }

  function abrirModalPago(prestamo) {
    setPrestamoSeleccionado(prestamo)
    setMontoPago('')
    setMetodoPago('efectivo')
    setNotasPago('')
    setMostrarModalPago(true)
  }

  async function registrarPago(e) {
    e.preventDefault()
    if (!montoPago || parseFloat(montoPago) <= 0) {
      alert('Ingresa un monto válido')
      return
    }

    setCargandoPago(true)
    const nuevoPago = {
      prestamo_id: prestamoSeleccionado.id,
      monto: parseFloat(montoPago),
      fecha_pago: new Date().toISOString().split('T')[0],
      metodo_pago: metodoPago,
      notas: notasPago || null,
      usuario_id: userId
    }

    const { error } = await supabase.from('pagos').insert([nuevoPago])
    if (error) {
      alert('Error al registrar pago: ' + error.message)
    } else {
      setMostrarModalPago(false)
      setPrestamoSeleccionado(null)
      cargarPrestamos(userId)
    }
    setCargandoPago(false)
  }

  function calcularTotalPagado(prestamo) {
    if (!prestamo.pagos || prestamo.pagos.length === 0) return 0
    return prestamo.pagos.reduce((sum, pago) => sum + pago.monto, 0)
  }

  function abrirFactura(pago, prestamo) {
    setPagoSeleccionado({ pago, prestamo })
    setFacturaVisible(true)
  }

  const formatear = (v) => new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(v || 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-blue-500/30">💰</span>
            Préstamos
          </h1>
          <p className="text-gray-500 mt-1">Gestiona todos tus préstamos</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-2xl shadow-lg border border-gray-100 flex items-center gap-2">
          <DollarSign className="text-emerald-500" size={18} />
          <span className="text-sm font-medium text-gray-700">{prestamos.filter(p => p.estado === 'activo').length} activos</span>
        </div>
      </div>

      {/* Formulario */}
      <form onSubmit={crearPrestamo} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Plus className="text-blue-500" size={20} />
          Nuevo Préstamo
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" required>
            <option value="">Seleccionar cliente...</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>{c.nombre} - {c.cedula}</option>
            ))}
          </select>
          <input type="number" min="0" placeholder="Monto ($)" value={monto} onChange={(e) => setMonto(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" required />
          <input type="number" min="0" max="100" placeholder="Interés %" value={tasaInteres} onChange={(e) => setTasaInteres(parseFloat(e.target.value) || 0)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" />
          <select value={plazoMeses} onChange={(e) => setPlazoMeses(parseInt(e.target.value))} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition">
            <option value={1}>1 mes</option>
            <option value={2}>2 meses</option>
            <option value={3}>3 meses</option>
            <option value={6}>6 meses</option>
          </select>
        </div>

        {monto > 0 && (
          <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border-2 border-blue-200">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xs text-blue-600 font-bold uppercase">Monto</p>
                <p className="text-xl font-bold text-blue-900">{formatear(monto)}</p>
              </div>
              <div>
                <p className="text-xs text-blue-600 font-bold uppercase">Interés</p>
                <p className="text-xl font-bold text-blue-900">{formatear(totalCalcular - (parseFloat(monto) || 0))}</p>
              </div>
              <div>
                <p className="text-xs text-blue-600 font-bold uppercase">Total a Pagar</p>
                <p className="text-xl font-bold text-blue-900">{formatear(totalCalcular)}</p>
              </div>
            </div>
          </div>
        )}

        <button type="submit" className="mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition shadow-lg shadow-blue-500/30 font-semibold">
          + Crear Préstamo
        </button>
      </form>

      {/* Lista */}
      <div>
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Clock className="text-gray-400" size={20} />
          Préstamos Activos
        </h2>
        {loading ? (
          <p className="text-gray-500">Cargando...</p>
        ) : prestamos.length === 0 ? (
          <p className="text-gray-500">No hay préstamos aún.</p>
        ) : (
          <div className="space-y-4">
            {prestamos.map((p) => {
              const pagado = calcularTotalPagado(p)
              const pendiente = p.total_a_pagar - pagado
              return (
                <div key={p.id} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6 hover:shadow-2xl transition-all duration-300">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-bold text-gray-900 text-lg">{p.clientes?.nombre || 'Sin cliente'}</h3>
                        <span className={p.estado === 'activo' ? 'badge-active' : p.estado === 'pagado' ? 'badge-paid' : 'badge-overdue'}>
                          {p.estado === 'activo' ? 'Activo' : p.estado === 'pagado' ? 'Pagado' : 'Vencido'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                        <div><span className="text-gray-500 text-sm">Monto:</span> <span className="font-bold text-gray-900">{formatear(p.monto)}</span></div>
                        <div><span className="text-gray-500 text-sm">Total:</span> <span className="font-bold text-gray-900">{formatear(p.total_a_pagar)}</span></div>
                        <div><span className="text-gray-500 text-sm">Pagado:</span> <span className="font-bold text-emerald-600">{formatear(pagado)}</span></div>
                        <div><span className="text-gray-500 text-sm">Pendiente:</span> <span className={`font-bold ${pendiente > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatear(pendiente)}</span></div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => abrirModalPago(p)} disabled={p.estado === 'pagado' || pendiente <= 0} className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2 rounded-2xl hover:from-emerald-600 hover:to-teal-600 transition shadow-lg shadow-emerald-500/30 font-semibold text-sm disabled:opacity-50">
                        + Registrar Pago
                      </button>
                      <select value={p.estado} onChange={(e) => cambiarEstado(p.id, e.target.value)} className="text-sm border-2 border-gray-200 rounded-2xl px-3 py-2 focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition bg-white">
                        <option value="activo">Activo</option>
                        <option value="pagado">Pagado</option>
                        <option value="vencido">Vencido</option>
                      </select>
                    </div>
                  </div>

                  {/* Historial de pagos */}
                  {p.pagos && p.pagos.length > 0 && (
                    <div className="mt-3 pt-3 border-t-2 border-gray-100">
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Historial de Pagos</p>
                      <div className="space-y-1">
                        {p.pagos.map((pago) => (
                          <div key={pago.id} className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">{new Date(pago.fecha_pago).toLocaleDateString('es-CO')}</span>
                            <span className="font-bold text-emerald-600">{formatear(pago.monto)}</span>
                            <span className="text-xs text-gray-400 bg-white px-2 py-1 rounded-lg border border-gray-200">
                              {pago.metodo_pago === 'efectivo' ? '💰 Efectivo' : pago.metodo_pago === 'transferencia' ? '🏦 Transferencia' : '📱 Nequi/Daviplata'}
                            </span>
                            <button
                              onClick={() => abrirFactura(pago, p)}
                              className="text-xs bg-blue-500 text-white px-3 py-1 rounded-lg hover:bg-blue-600 transition shadow-lg shadow-blue-500/30"
                            >
                              📄 Factura
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Pago */}
      {mostrarModalPago && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-white/50">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">💰 Registrar Pago</h2>
            {prestamoSeleccionado && (
              <div className="mb-4 p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl">
                <p className="text-sm text-gray-600">Cliente: <span className="font-bold text-gray-900">{prestamoSeleccionado.clientes?.nombre}</span></p>
                <p className="text-sm text-gray-600">Total: <span className="font-bold text-gray-900">{formatear(prestamoSeleccionado.total_a_pagar)}</span></p>
                <p className="text-sm text-gray-600">Pendiente: <span className="font-bold text-red-600">{formatear(prestamoSeleccionado.total_a_pagar - calcularTotalPagado(prestamoSeleccionado))}</span></p>
              </div>
            )}
            <form onSubmit={registrarPago}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Monto a pagar ($) *</label>
                  <input type="number" min="0" step="1000" placeholder="Ej: 100000" value={montoPago} onChange={(e) => setMontoPago(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Método de pago</label>
                  <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition">
                    <option value="efectivo">💰 Efectivo</option>
                    <option value="transferencia">🏦 Transferencia</option>
                    <option value="nequi">📱 Nequi</option>
                    <option value="daviplata">📱 Daviplata</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Notas (opcional)</label>
                  <input type="text" placeholder="Observaciones..." value={notasPago} onChange={(e) => setNotasPago(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => { setMostrarModalPago(false); setPrestamoSeleccionado(null) }} className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-2xl hover:bg-gray-50 transition font-semibold">
                  Cancelar
                </button>
                <button type="submit" disabled={cargandoPago} className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-3 rounded-2xl hover:from-emerald-600 hover:to-teal-600 transition shadow-lg shadow-emerald-500/30 font-semibold disabled:opacity-50">
                  {cargandoPago ? 'Guardando...' : '✅ Registrar Pago'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Factura */}
      {facturaVisible && pagoSeleccionado && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl h-[90vh] p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">📄 Factura de Pago</h2>
              <button onClick={() => { setFacturaVisible(false); setPagoSeleccionado(null) }} className="bg-red-500 text-white px-4 py-2 rounded-xl hover:bg-red-600 transition">
                Cerrar
              </button>
            </div>
            <div className="w-full h-[calc(90vh-80px)]">
              <PDFViewer width="100%" height="100%">
                <FacturaPDF
                  pago={pagoSeleccionado.pago}
                  cliente={pagoSeleccionado.prestamo.clientes}
                  prestamo={pagoSeleccionado.prestamo}
                />
              </PDFViewer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Prestamos