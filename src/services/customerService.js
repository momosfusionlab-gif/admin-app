import { fetchAllOrders } from './orderService';
import { supabase } from './supabaseClient';

export async function fetchAllCustomersWithOrders() {
  const [{ data: customerRows, error: custError }, orders] = await Promise.all([
    supabase
      .from('customer_details')
      .select('id, user_id, first_name, last_name, phone_number, created_at')
      .order('created_at', { ascending: false }),
    fetchAllOrders(),
  ]);

  if (custError) throw custError;

  const customers = (customerRows || []).map((cust) => {
    const custOrders = orders.filter(
      (o) =>
        o.customer_id === cust.user_id ||
        o.customer_id === cust.id
    );
    const totalSpent = custOrders.reduce(
      (sum, o) => sum + Number(o.total_amount ?? 0),
      0
    );

    return {
      ...cust,
      orders: custOrders,
      orderCount: custOrders.length,
      totalSpent,
    };
  });

  const hasRlsGap = customers.length === 0 && orders.length > 0;
  return { customers, hasRlsGap };
}
