import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://cfahtobdaysnmaufqfvw.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmYWh0b2JkYXlzbm1hdWZxZnZ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2Mjc1MjAsImV4cCI6MjA5NTIwMzUyMH0.Dzr-0owk1dshrFk9mFy8BjmUvQx6x72KuYa3XbQRwZc'

export const supabase = createClient(supabaseUrl, supabaseKey)