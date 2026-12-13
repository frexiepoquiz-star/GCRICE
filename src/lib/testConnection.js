
import { supabase } from './supabase.js'

async function testConnection() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .limit(1)

  if (error) {
    console.error('Supabase connection test:', error.message)
  } else {
    console.log('Supabase connected! Products table is accessible.')
    console.log(data)
  }
}

testConnection()
