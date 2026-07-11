import { useState, useEffect } from 'react'
import { getCurrentUserId } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { 
  DollarSign, TrendingUp, Users, Clock, 
  Wallet, Calendar, Activity, Zap, 
  ArrowUpRight, Sparkles, HandCoins,
  CircleDollarSign, Building2, BarChart3,
  AlertCircle, PieChart
} from 'lucide-react'

function Dashboard() {
  const [cargando, setCargando] = useState(true)
  const [stats, setStats] = useState({
    totalPrestado: 0,
    totalIntereses: 0,
    totalPendiente: 0,
    totalPagado: 0,
    clientes: 0,
    prestamosActivos: 0,
    pagosMes: 0,
    totalPrestamos: 0
  })
  const [pagosRecientes, setPagosRecientes] = useState([])
  const [prestamosProximos, setPrestamosProximos] = useState([])

  useEffect(() => {
    async function init() {
      try {
        const id = await getCurrentUserId()
        if (id) {
          await cargarDatos(id)
        } else {
          console.error('No se pudo obtener el userId')
          setCargando(false)
        }
      } catch (error) {
        console.error('Error en Dashboard init:', error)
        setCargando(false)
      }
    }
    init()
  }, [])

  async function cargarDatos(uid) {
    setCargando(true)
    try {
      // 1. Obtener clientes (tabla: clientes, no clients)
      const { data: clientesData, error: clientesError } = await supabase
        .from('clientes')
        .select('id')
        .eq('usuario_id', uid)

      if (clientesError) {
        console.error('Error cargando clientes:', clientesError)
      }

      // 2. Obtener préstamos
      const { data: prestamosData, error: prestamosError } = await supabase
        .from('prestamos')
        .select('*')
        .eq('usuario_id', uid)

      if (prestamosError) {
        console.error('Error cargando préstamos:', prestamosError)
        setCargando(false)
        return
      }

      // 3. Obtener pagos del mes
      const hoy = new Date()
      const primerDiaMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
      const { data: pagosMesData } = await supabase
        .from('pagos')
        .select('*')
        .eq('usuario_id', uid)
        .gte('fecha_pago', primerDiaMes.toISOString().split('T')[0])

      // 4. Obtener todos los pagos (para calcular totales y recientes)
      const { data: todosPagos } = await supabase
        .from('pagos')
        .select('*, prestamos(cliente_id)')
        .eq('usuario_id', uid)

      // 5. Obtener nombres de clientes para los pagos
      const { data: clientesNombres } = await supabase
        .from('clientes')
        .select('id, nombre')
        .eq('usuario_id', uid)

      const clientesMap = {}
      clientesNombres?.forEach(c => {
        clientesMap[c.id] = c.nombre
      })

      // 6. Calcular estadísticas
      let totalPrestado = 0
      let totalIntereses = 0
      let totalPagado = 0
      let prestamosActivos = 0

      prestamosData?.forEach(p => {
        totalPrestado += p.monto || 0
        totalIntereses += (p.total_a_pagar - p.monto) || 0
        if (p.estado === 'activo') prestamosActivos++
      })

      // Calcular total pagado desde la tabla pagos
      todosPagos?.forEach(p => {
        totalPagado += p.monto || 0
      })

      // Obtener cliente_id para cada pago
      const pagosConCliente = todosPagos?.map(p => {
        const clienteId = p.prestamos?.cliente_id
        return {
          ...p,
          cliente: clientesMap[clienteId] || 'Sin cliente'
        }
      }) || []

      // Pagos recientes (últimos 5)
      const pagosOrdenados = pagosConCliente
        .sort((a, b) => new Date(b.fecha_pago) - new Date(a.fecha_pago))
        .slice(0, 5)

      setPagosRecientes(pagosOrdenados)

      const totalPendiente = totalPrestado + totalIntereses - totalPagado

      setStats({
        totalPrestado,
        totalIntereses,
        totalPendiente,
        totalPagado,
        clientes: clientesData?.length || 0,
        prestamosActivos,
        pagosMes: pagosMesData?.length || 0,
        totalPrestamos: prestamosData?.length || 0
      })

      // 7. Préstamos próximos a vencer (7 días)
      const hoyDate = new Date()
      const fechaLimite = new Date()
      fechaLimite.setDate(fechaLimite.getDate() + 7)

      // Obtener nombres de clientes para préstamos
      const prestamosConCliente = await Promise.all(
        (prestamosData || [])
          .filter(p => p.estado === 'activo')
          .filter(p => {
            const fechaFin = new Date(p.fecha_fin)
            return fechaFin >= hoyDate && fechaFin <= fechaLimite
          })
          .slice(0, 5)
          .map(async (p) => {
            const { data: cliente } = await supabase
              .from('clientes')
              .select('nombre')
              .eq('id', p.cliente_id)
              .single()
            return {
              ...p,
              clientes: cliente || { nombre: 'Sin cliente' }
            }
          })
      )

      setPrestamosProximos(prestamosConCliente || [])

    } catch (error) {
      console.error('Error en cargarDatos:', error)
    }
    setCargando(false)
  }

  const formatear = (v) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0
    }).format(v || 0)
  }

  const formatearFecha = (f) => {
    if (!f) return 'N/A'
    return new Date(f).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const diasParaVencer = (fechaFin) => {
    const hoy = new Date()
    const fin = new Date(fechaFin)
    return Math.ceil((fin - hoy) / (1000 * 60 * 60 * 24))
  }

  const totalACobrar = stats.totalPrestado + stats.totalIntereses
  const porcentajeCobro = totalACobrar > 0 
    ? Math.round((stats.totalPagado / totalACobrar) * 100)
    : 0

  if (cargando) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded-2xl"></div>
            <div className="h-64 bg-gray-200 rounded-2xl"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-blue-500/30 hover:scale-110 transition-transform duration-300">
              📊
            </span>
            Dashboard
          </h1>
          <p className="text-gray-500 mt-1">Resumen general de tu negocio</p>
        </div>
        <div className="flex items-center gap-3 bg-white/90 backdrop-blur-sm px-5 py-2.5 rounded-2xl shadow-lg border border-white/50 hover:shadow-xl transition-all duration-300">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <span className="text-sm font-medium text-gray-700">Actualizado ahora</span>
          <Sparkles className="text-yellow-500" size={18} />
        </div>
      </div>

      {/* 4 Tarjetas Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-2xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-[1.03] hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">Total Prestado</p>
              <p className="text-3xl font-bold mt-1 group-hover:scale-105 transition-transform duration-300">{formatear(stats.totalPrestado)}</p>
              <p className="text-blue-300 text-sm mt-1 flex items-center gap-1">
                <ArrowUpRight size={16} className="group-hover:translate-x-1 transition-transform" />
                {stats.totalPrestamos} préstamos
              </p>
            </div>
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur group-hover:bg-white/30 transition-all duration-300">
              <DollarSign className="text-white" size={28} />
            </div>
          </div>
          <div className="mt-3 h-1 w-full bg-white/20 rounded-full overflow-hidden">
            <div className="h-full w-full bg-white/40 rounded-full"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 rounded-2xl p-6 text-white shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-[1.03] hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">Intereses</p>
              <p className="text-3xl font-bold mt-1 group-hover:scale-105 transition-transform duration-300">{formatear(stats.totalIntereses)}</p>
              <p className="text-emerald-300 text-sm mt-1 flex items-center gap-1">
                <TrendingUp size={16} className="group-hover:translate-x-1 transition-transform" />
                Rendimiento {stats.totalPrestado > 0 ? Math.round((stats.totalIntereses / stats.totalPrestado) * 100) : 0}%
              </p>
            </div>
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur group-hover:bg-white/30 transition-all duration-300">
              <TrendingUp className="text-white" size={28} />
            </div>
          </div>
          <div className="mt-3 h-1 w-full bg-white/20 rounded-full overflow-hidden">
            <div className="h-full w-2/3 bg-white/40 rounded-full"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-orange-700 rounded-2xl p-6 text-white shadow-2xl shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-[1.03] hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-amber-200 text-xs font-semibold uppercase tracking-wider">Por Cobrar</p>
              <p className="text-3xl font-bold mt-1 group-hover:scale-105 transition-transform duration-300">{formatear(stats.totalPendiente)}</p>
              <p className="text-amber-300 text-sm mt-1 flex items-center gap-1">
                <HandCoins size={16} className="group-hover:translate-x-1 transition-transform" />
                Dinero en la calle
              </p>
            </div>
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur group-hover:bg-white/30 transition-all duration-300">
              <HandCoins className="text-white" size={28} />
            </div>
          </div>
          <div className="mt-3 h-1 w-full bg-white/20 rounded-full overflow-hidden">
            <div className="h-full w-1/2 bg-white/40 rounded-full"></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 via-purple-600 to-pink-700 rounded-2xl p-6 text-white shadow-2xl shadow-purple-500/30 hover:shadow-purple-500/50 hover:scale-[1.03] hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-purple-200 text-xs font-semibold uppercase tracking-wider">Clientes</p>
              <p className="text-3xl font-bold mt-1 group-hover:scale-105 transition-transform duration-300">{stats.clientes}</p>
              <p className="text-purple-300 text-sm mt-1 flex items-center gap-1">
                <Building2 size={16} className="group-hover:translate-x-1 transition-transform" />
                Activos en cartera
              </p>
            </div>
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur group-hover:bg-white/30 transition-all duration-300">
              <Users className="text-white" size={28} />
            </div>
          </div>
          <div className="mt-3 h-1 w-full bg-white/20 rounded-full overflow-hidden">
            <div className="h-full w-3/4 bg-white/40 rounded-full"></div>
          </div>
        </div>
      </div>

      {/* Stats Secundarios */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-1 transition-all duration-300 cursor-default">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Préstamos Activos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.prestamosActivos}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-2xl">
              <CircleDollarSign className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-1 transition-all duration-300 cursor-default">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Pagado</p>
              <p className="text-3xl font-bold text-emerald-600 mt-1">{formatear(stats.totalPagado)}</p>
            </div>
            <div className="p-3 bg-emerald-100 rounded-2xl">
              <Wallet className="text-emerald-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-1 transition-all duration-300 cursor-default">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pagos este Mes</p>
              <p className="text-3xl font-bold text-blue-600 mt-1">{stats.pagosMes}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-2xl">
              <Calendar className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-xl border border-white/50 hover:shadow-2xl hover:scale-[1.02] hover:-translate-y-1 transition-all duration-300 cursor-default">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Préstamos</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.totalPrestamos}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-2xl">
              <BarChart3 className="text-purple-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Progreso */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-300">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl text-white shadow-lg shadow-emerald-500/30">
              <PieChart size={20} />
            </div>
            <span className="font-bold text-gray-700 text-lg">Progreso de Cobro</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold text-emerald-600">{porcentajeCobro}%</span>
            <Zap className="text-yellow-500" size={22} />
          </div>
        </div>
        <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
          <div 
            className="h-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 rounded-full transition-all duration-700 shadow-lg shadow-emerald-500/30"
            style={{ width: `${Math.min(porcentajeCobro, 100)}%` }}
          ></div>
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-500">
          <span className="font-medium">0%</span>
          <span className="font-medium">{formatear(stats.totalPagado)} cobrado de {formatear(totalACobrar)}</span>
          <span className="font-medium">100%</span>
        </div>
      </div>

      {/* Dos columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pagos Recientes */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <div className="p-2 bg-blue-500 rounded-xl text-white shadow-lg shadow-blue-500/30">
                <Clock size={18} />
              </div>
              Pagos Recientes
            </h2>
            <span className="text-xs text-gray-400 font-medium bg-gray-100 px-3 py-1 rounded-full">Últimos 5</span>
          </div>
          {pagosRecientes.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">No hay pagos registrados</p>
          ) : (
            <div className="space-y-3">
              {pagosRecientes.map((pago) => (
                <div key={pago.id} className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl hover:shadow-md hover:scale-[1.01] transition-all duration-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-emerald-500/30">
                      {pago.cliente?.charAt(0) || '?'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{pago.cliente}</p>
                      <p className="text-xs text-gray-500">{formatearFecha(pago.fecha_pago)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-emerald-600">{formatear(pago.monto)}</span>
                    <span className="text-sm bg-white px-2 py-1 rounded-lg shadow-sm border border-gray-200">
                      {pago.metodo_pago === 'efectivo' ? '💰' : 
                       pago.metodo_pago === 'transferencia' ? '🏦' : '📱'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Próximos Vencimientos */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/50 hover:shadow-2xl transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <div className="p-2 bg-red-500 rounded-xl text-white shadow-lg shadow-red-500/30">
                <AlertCircle size={18} />
              </div>
              Próximos Vencimientos
            </h2>
            <span className="text-xs text-gray-400 font-medium bg-gray-100 px-3 py-1 rounded-full">7 días</span>
          </div>
          {prestamosProximos.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm">✅ No hay préstamos por vencer pronto</p>
              <p className="text-xs text-gray-400 mt-1">Todo está al día</p>
            </div>
          ) : (
            <div className="space-y-3">
              {prestamosProximos.map((prestamo) => {
                const dias = diasParaVencer(prestamo.fecha_fin)
                const esUrgente = dias <= 2
                return (
                  <div key={prestamo.id} className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all duration-200 hover:shadow-lg hover:scale-[1.01] ${
                    esUrgente 
                      ? 'bg-gradient-to-r from-red-50 to-rose-50 border-red-200 shadow-lg shadow-red-500/10' 
                      : 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200'
                  }`}>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{prestamo.clientes?.nombre || 'Sin cliente'}</p>
                      <p className="text-xs text-gray-500">📅 Vence: {formatearFecha(prestamo.fecha_fin)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">{formatear(prestamo.total_a_pagar)}</p>
                      <p className={`text-xs font-bold ${esUrgente ? 'text-red-600 animate-pulse' : 'text-amber-600'}`}>
                        {dias === 0 ? '⚠️ Vence HOY' : 
                         dias === 1 ? '⚠️ Vence MAÑANA' :
                         `⏰ ${dias} días`}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard