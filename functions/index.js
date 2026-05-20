const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

const FLUTTERWAVE_SECRET =
  process.env.FLUTTERWAVE_SECRET || functions.config().flutterwave?.secret;
const FLUTTERWAVE_API = 'https://api.flutterwave.com/v3/payments';
const REDIRECT_URL = 'https://pivvo-d8371.web.app/?payment=flutterwave';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'OPTIONS,POST',
};

exports.createFlutterwaveCheckout = functions.https.onRequest(async (req, res) => {
  Object.entries(corsHeaders).forEach(([key, value]) => res.set(key, value));

  if (req.method === 'OPTIONS') {
    return res.status(204).send('');
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!FLUTTERWAVE_SECRET) {
    return res.status(500).json({ error: 'Flutterwave secret not configured' });
  }

  const body = req.body || {};
  const amount =
    typeof body.amount === 'string'
      ? Number(body.amount.toString().replace(/[^0-9.]/g, ''))
      : body.amount;
  const { currency = 'KES', customerEmail, customerName, packageId, packageName, coinsToAdd, uid } = body;

  if (!amount || !customerEmail || !customerName || !packageId || !packageName || !coinsToAdd || !uid) {
    return res.status(400).json({ error: 'Missing required payment fields' });
  }

  const txRef = `pivvo_${uid}_${Date.now()}`;
  const payload = {
    tx_ref: txRef,
    amount: amount.toFixed(2),
    currency,
    redirect_url: REDIRECT_URL,
    customer: {
      email: customerEmail,
      name: customerName,
    },
    customization: {
      title: 'Pivvo Coins',
      description: `${packageName} purchase`,
    },
    meta: {
      uid,
      packageId,
      packageName,
      coinsToAdd,
    },
  };

  const flutterwaveResponse = await fetch(FLUTTERWAVE_API, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${FLUTTERWAVE_SECRET}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const flutterwaveData = await flutterwaveResponse.json();
  if (!flutterwaveResponse.ok || flutterwaveData.status !== 'success') {
    return res.status(flutterwaveResponse.status || 500).json(flutterwaveData);
  }

  const link = flutterwaveData.data?.link || flutterwaveData.data?.authorization_url;
  if (!link) {
    return res.status(500).json({ error: 'No checkout link returned from Flutterwave' });
  }

  await db.collection('paymentRequests').add({
    provider: 'flutterwave',
    userId: uid,
    packageId,
    packageName,
    coinsToAdd,
    amount: amount.toFixed(2),
    currency,
    txRef,
    status: 'pending',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    flutterwaveData,
  });

  return res.json({ link, txRef });
});
