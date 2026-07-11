import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { getCurrentUserId } from '../lib/auth'
import { Users, Plus } from 'lucide-react'

function Clientes() {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState(null)
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [direccion, setDireccion] = useState('')
  const [cedula, setCedula] = useState('')
useEffect(() => {
  async function init() {
    try {
      const id = await getCurrentUserId()
      console.log('UserId en Clientes:', id)
      if (id) {
        setUserId(id)
        await cargarClientes(id)
      }
    } catch (error) {
      console.error('Error en Clientes init:', error)
    }
  }
  init()
}, [])

  async function cargarClientes(uid) {
    setLoading(true)
    const { data } = await supabase
      .from('clientes')
      .select('*')
      .eq('usuario_id', uid)
      .order('created_at', { ascending: false })
    setClientes(data || [])
    setLoading(false)
  }

  async function agregarCliente(e) {
    e.preventDefault()
    if (!nombre || !telefono || !cedula) {
      alert('Nombre, teléfono y cédula son obligatorios')
      return
    }

    setLoading(true)
    await supabase.from('clientes').insert([{
      nombre,
      telefono,
      direccion: direccion || null,
      cedula,
      usuario_id: userId
    }])

    setNombre('')
    setTelefono('')
    setDireccion('')
    setCedula('')
    cargarClientes(userId)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-blue-500/30">👥</span>
            Clientes
          </h1>
          <p className="text-gray-500 mt-1">Gestiona tu cartera de clientes</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-2xl shadow-lg border border-gray-100 flex items-center gap-2">
          <Users className="text-blue-500" size={18} />
          <span className="text-sm font-medium text-gray-700">{clientes.length} clientes</span>
        </div>
      </div>

      {/* Formulario */}
      <form onSubmit={agregarCliente} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Plus className="text-blue-500" size={20} />
          Agregar Cliente
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <input type="text" placeholder="Nombre completo *" value={nombre} onChange={(e) => setNombre(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" required />
          <input type="text" placeholder="Cédula *" value={cedula} onChange={(e) => setCedula(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" required />
          <input type="text" placeholder="Teléfono *" value={telefono} onChange={(e) => setTelefono(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" required />
          <input type="text" placeholder="Dirección (opcional)" value={direccion} onChange={(e) => setDireccion(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition" />
        </div>
        <button type="submit" disabled={loading} className="mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition shadow-lg shadow-blue-500/30 font-semibold disabled:opacity-50">
          {loading ? 'Guardando...' : '+ Agregar Cliente'}
        </button>
      </form>

      {/* Lista */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Nombre</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Cédula</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Teléfono</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Dirección</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {clientes.map((c) => (
                <tr key={c.id} className="hover:bg-blue-50/50 transition duration-200">
                  <td className="px-4 py-3 text-sm font-semibold text-gray-900">{c.nombre}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.cedula}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.telefono}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{c.direccion || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default Clientes