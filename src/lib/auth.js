import { supabase } from './supabase'

// Obtener el usuario actual
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Obtener el ID del usuario actual
export async function getCurrentUserId() {
  const user = await getCurrentUser()
  return user?.id || null
}

// Verificar si el usuario está autenticado
export async function isAuthenticated() {
  const user = await getCurrentUser()
  return !!user
}

// Cerrar sesión
export async function logout() {
  await supabase.auth.signOut()
  window.location.href = '/login'
}