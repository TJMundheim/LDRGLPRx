// Shared by credit-refills and refill-price: Orders row -> its encounter -> refillAuth. No name or email is ever printed.
import { ddbLib } from './push-patch-partner-orders.mjs';

/** Returns { order, Key, auth }; calls refuse(why) when the order cannot carry refills. */
export async function loadRefillOrder({ ddb, orderId, mode, refuse }) {
  const { GetCommand } = ddbLib();
  const order = (await ddb.send(new GetCommand({ TableName: 'Orders', Key: { orderId }, ProjectionExpression: 'contactId, encounterId, #m, email', ExpressionAttributeNames: { '#m': 'mode' } }))).Item;
  if (!order) return refuse('order not found.');
  if (order.mode !== mode) return refuse(`that order is a ${order.mode} order; use --mode ${order.mode}.`);
  if (!order.encounterId) return refuse('that Orders row has no encounterId. Use the original approved order, not a refill or an older checkout order.');
  const Key = { contactId: order.contactId, sk: `encounter#${order.encounterId}` };
  const auth = (await ddb.send(new GetCommand({ TableName: 'PatientRecords', Key, ProjectionExpression: 'refillAuth', ConsistentRead: true }))).Item?.refillAuth;
  if (!auth) return refuse('that order has no refill authorization, so it has no refills.');
  return { order, Key, auth };
}

/** Conditional write on refillAuth; a lost race writes nothing and refuses. */
export async function updateRefillAuth({ ddb, Key, set, condition, names, values, refuse }) {
  const { UpdateCommand } = ddbLib();
  try {
    await ddb.send(new UpdateCommand({ TableName: 'PatientRecords', Key, UpdateExpression: `SET ${set}, updatedAt = :now`, ConditionExpression: `attribute_exists(refillAuth) AND ${condition}`,
      ...(names ? { ExpressionAttributeNames: names } : {}), ExpressionAttributeValues: { ...values, ':now': new Date().toISOString() } }));
  } catch (e) { if (e.name === 'ConditionalCheckFailedException') return refuse('the refill authorization changed while this ran; nothing was written. Run it again.'); throw e; }
}
export const refillLine = (orderId, auth) => `order ...${orderId.slice(-6)} (${auth.sku}, refills ${auth.refillsUsed}/${auth.refillsAuthorized} used, ${auth.status})`;
