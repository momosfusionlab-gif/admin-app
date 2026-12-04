import { supabase } from './supabaseClient';

const ORDER_ITEMS_SELECT = '*, order_items(*, products(id, name, image_url, price))';

async function attachCustomerDetails(orders) {
  if (!Array.isArray(orders) || orders.length === 0) return orders;

  const customerIds = [
    ...new Set(orders.map((o) => o.customer_id).filter(Boolean)),
  ];
  if (customerIds.length === 0) return orders;

  const byKey = new Map();

  const { data: byUserId } = await supabase
    .from('customer_details')
    .select('id, user_id, first_name, last_name, phone_number')
    .in('user_id', customerIds);

  for (const row of byUserId || []) {
    if (row.user_id) byKey.set(row.user_id, row);
    if (row.id) byKey.set(row.id, row);
  }

  const missingIds = customerIds.filter((cid) => !byKey.has(cid));
  if (missingIds.length > 0) {
    const { data: byId } = await supabase
      .from('customer_details')
      .select('id, user_id, first_name, last_name, phone_number')
      .in('id', missingIds);

    for (const row of byId || []) {
      if (row.id) byKey.set(row.id, row);
      if (row.user_id) byKey.set(row.user_id, row);
    }
  }

  return orders.map((order) => ({
    ...order,
    customer_details:
      order.customer_details || byKey.get(order.customer_id) || null,
  }));
}

export async function fetchAllOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_ITEMS_SELECT)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return attachCustomerDetails(data || []);
}

export async function fetchOrderById(orderId) {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_ITEMS_SELECT)
    .eq('id', orderId)
    .single();

  if (error) throw error;
  const [enriched] = await attachCustomerDetails([data]);
  return enriched;
}

export async function updateOrderStatus(orderId, status) {
  const normalizedStatus = String(status).trim().toLowerCase();
  const { data, error } = await supabase
    .from('orders')
    .update({ status: normalizedStatus })
    .eq('id', orderId)
    .select(ORDER_ITEMS_SELECT)
    .single();

  if (error) throw error;
  const [enriched] = await attachCustomerDetails([data]);
  return enriched;
}
