import { createClient } from '@supabase/supabase-js'

// Replace with your Project URL and Key
const supabaseUrl = 'https://aqkxztdzzeothveiwbsx.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFxa3h6dGR6emVvdGh2ZWl3YnN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxNDAxMDEsImV4cCI6MjA4NzcxNjEwMX0.ABrj5NCIs79f1eDNJ1MDSgs0tk4aM4mZaVFz-74OORo'

export const supabase = createClient(supabaseUrl, supabaseKey)