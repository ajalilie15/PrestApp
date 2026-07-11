import { createClient } from '@supabase/supabase-js'

// 🔴 REEMPLAZA con tus datos de Supabase
const supabaseUrl = 'https://pjdhiqtvdtiudpsquiyw.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqZGhpcXR2ZHRpdWRwc3F1aXl3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM1OTkxMTYsImV4cCI6MjA5OTE3NTExNn0._VtiVUhZ7FfrL_pjwTel-9t41v7usMWKJcdi1fq3m24'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)