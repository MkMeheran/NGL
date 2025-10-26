import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://sqbkrtutzaswbzszdysg.supabase.co'
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNxYmtydHV0emFzd2J6c3pkeXNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyMjg1MTYsImV4cCI6MjA3NjgwNDUxNn0.CJQkL_xBq6YR18Xw_I2o5l7QlYPNsnqQBRom9qVmoLQ'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
